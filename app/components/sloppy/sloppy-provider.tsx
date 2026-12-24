"use client";

import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import {
	DefaultChatTransport,
	lastAssistantMessageIsCompleteWithToolCalls,
	type HttpChatTransportInitOptions,
	type TextUIPart,
} from "ai";
import { useChat } from "@ai-sdk/react";
import type { Editor } from "slate";
import { useSlateStatic } from "slate-react";
import { createStore, type StoreApi } from "zustand/vanilla";
import { apiPrefixFor } from "@/lib/gateway/prefix";
import { tapToolInputText } from "@/lib/agent/tap-tool-input";
import type { Effort, ModelRef } from "@/lib/connectors/types";
import { useProject } from "@/lib/project/use-project";
import { useDefaultModels } from "@/lib/connectors/use-default-models";
import {
	hasPendingToolCall,
	settleUnansweredCalls,
	unsentMessages,
} from "@/lib/agent/messages";
import { sloppyMetadataSchema, type SloppyMessage } from "@/lib/agent/types";
import {
	DRAFTING_TOOLS,
	SCRIPT_STREAM_FIELDS,
	type AgentToolName,
} from "@/lib/agent/tools/registry";
import { useAgentTools } from "@/lib/agent/tools/use-agent-tools";
import { createRequiredContext } from "@/lib/components/create-required-context";
import { createScriptSink } from "@/lib/script/script-writer";
import {
	useProjectId,
	useInitialTranscript,
} from "@/lib/project/project-provider";
import { fetchOrThrow } from "@/lib/clients/http";
import { toastError } from "@/lib/toast-error";

const STOPPED_TEXT = "Stopped by you before the editor finished it";

type SloppyControl = {
	/** Starts a turn, or queues the message while one runs. */
	send: (message: string) => void;
	/** What waits to be sent. A store, so only what lists it re-renders. */
	queue: StoreApi<TextUIPart[]>;
	/** Ends the turn; whatever is queued starts the next one. */
	stop: () => void;
	loading: boolean;
	writingScript: boolean;
};

// Split by update frequency: only the transcript changes per streamed token.
const [SloppyMessagesContext, useSloppyMessages] =
	createRequiredContext<SloppyMessage[]>("SloppyProvider");
const [SloppyControlContext, useSloppy] =
	createRequiredContext<SloppyControl>("SloppyProvider");

export { useSloppyMessages, useSloppy };

/** Writes each script-streaming call onto the canvas while its OSML is still streaming in. */
class SloppyTransport extends DefaultChatTransport<SloppyMessage> {
	private readonly editor: Editor;

	constructor(
		editor: Editor,
		options: HttpChatTransportInitOptions<SloppyMessage>,
	) {
		super(options);
		this.editor = editor;
	}

	protected processResponseStream(stream: ReadableStream<Uint8Array>) {
		return super
			.processResponseStream(stream)
			.pipeThrough(
				tapToolInputText(SCRIPT_STREAM_FIELDS, () =>
					createScriptSink(this.editor),
				),
			);
	}
}

/**
 * The ReAct loop. A step ends at a tool call, the editor runs it against the
 * canvas, and the result goes straight back as the next step, until the model
 * answers with text instead of another call. Queued messages go out together at
 * the next break: once a step's calls are answered, or once the turn ends.
 */
export function SloppyProvider({ children }: { children: ReactNode }) {
	const projectId = useProjectId();
	const initialTranscript = useInitialTranscript();
	const editor = useSlateStatic();
	const runTool = useAgentTools();
	const model = useDefaultModels().text;
	const effort = useProject((state) => state.effort);
	const turnPick = useRef<ModelRef & { effort: Effort }>(undefined);
	// A stopped or failed turn drops the output of a tool call still in flight
	const turn = useRef<AbortController>(undefined);
	// Between steps the SDK reads as ready, with every call answered, until it sends the next one.
	const [loading, setLoading] = useState(false);
	// A store, so the SDK's callbacks read what is queued now, not at the last render.
	const [queue] = useState(() => createStore<TextUIPart[]>(() => []));

	const { messages, sendMessage, setMessages, stop, addToolOutput } =
		useChat<SloppyMessage>({
			messages: initialTranscript,
			messageMetadataSchema: sloppyMetadataSchema,
			// eslint-disable-next-line react-hooks/refs -- the SDK calls this per request, not per render
			transport: new SloppyTransport(editor, {
				fetch: fetchOrThrow,
				prepareSendMessagesRequest: ({ messages, body }) => {
					const picked = turnPick.current ?? { ...model, effort };
					return {
						api: `${apiPrefixFor(picked.provider)}/agent`,
						body: {
							...body,
							projectId,
							messages: unsentMessages(messages),
							...picked,
						},
					};
				},
			}),
			sendAutomaticallyWhen: (options): boolean =>
				!turn.current?.signal.aborted &&
				lastAssistantMessageIsCompleteWithToolCalls(options) &&
				!sendQueued(),
			// Not awaited: the SDK awaits each call in turn, so this runs a step's calls together.
			onToolCall: ({ toolCall }) => {
				const signal = turn.current?.signal;
				const call = {
					tool: toolCall.toolName as AgentToolName,
					toolCallId: toolCall.toolCallId,
				};
				void runTool(toolCall).then((outcome) => {
					if (signal?.aborted) return;
					addToolOutput(
						outcome.ok
							? { ...call, output: outcome.output }
							: {
									...call,
									state: "output-error",
									errorText: outcome.errorText,
								},
					);
				});
			},
			onFinish: ({ isAbort, isDisconnect, isError, finishReason }) => {
				// `stop` has already settled the turn, and may have started the next.
				if (isAbort) return;
				if (isDisconnect || isError) {
					turn.current?.abort();
					setMessages((current) => settleUnansweredCalls(current));
					setLoading(false);
				} else if (finishReason !== "tool-calls") {
					setLoading(false);
					sendQueued();
				}
			},
			onError: (error) => toastError(error, "Sloppy could not finish that"),
			throttle: 50,
		});

	/** Sends everything queued as one message, and says whether there was anything. */
	const sendQueued = useCallback(() => {
		const parts = queue.getState();
		if (parts.length === 0) return false;
		queue.setState([], true);
		turnPick.current = { ...model, effort };
		turn.current = new AbortController();
		setLoading(true);
		void sendMessage({ parts });
		return true;
	}, [queue, sendMessage, model, effort]);

	const writingScript = hasPendingToolCall(messages, DRAFTING_TOOLS);
	const control = useMemo<SloppyControl>(
		() => ({
			send: (message) => {
				queue.setState(
					(current) => [...current, { type: "text", text: message }],
					true,
				);
				if (!loading) sendQueued();
			},
			queue,
			stop: () => {
				turn.current?.abort();
				setLoading(false);
				void stop();
				setMessages((current) => settleUnansweredCalls(current, STOPPED_TEXT));
				sendQueued();
			},
			loading,
			writingScript,
		}),
		[queue, sendQueued, setLoading, setMessages, stop, loading, writingScript],
	);

	return (
		<SloppyControlContext value={control}>
			<SloppyMessagesContext value={messages}>{children}</SloppyMessagesContext>
		</SloppyControlContext>
	);
}
