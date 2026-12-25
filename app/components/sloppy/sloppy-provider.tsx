"use client";

import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ReactNode,
} from "react";
import {
	DefaultChatTransport,
	isTextUIPart,
	lastAssistantMessageIsCompleteWithToolCalls,
	type HttpChatTransportInitOptions,
	type TextUIPart,
} from "ai";
import { useChat } from "@ai-sdk/react";
import without from "lodash/without";
import type { Editor } from "slate";
import { useSlateStatic } from "slate-react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import { apiPrefixFor } from "@/lib/gateway/prefix";
import { tapToolInputText } from "@/lib/agent/tap-tool-input";
import type { Effort, ModelRef } from "@/lib/connectors/types";
import { useProject } from "@/lib/project/use-project";
import { useDefaultModels } from "@/lib/connectors/use-default-models";
import {
	hasPendingToolCall,
	settleUnansweredCalls,
} from "@/lib/agent/messages";
import {
	sloppyMetadataSchema,
	type GenerationRecap,
	type SloppyMessage,
	type SloppyTools,
} from "@/lib/agent/types";
import {
	DRAFTING_TOOLS,
	SCRIPT_STREAM_FIELDS,
	type AgentToolName,
} from "@/lib/agent/tools/registry";
import { useAgentTools } from "@/lib/agent/tools/use-agent-tools";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import { createRequiredContext } from "@/lib/components/create-required-context";
import { createScriptSink } from "@/lib/script/script-writer";
import {
	useProjectId,
	useInitialTranscript,
} from "@/lib/project/project-provider";
import { fetchOrThrow } from "@/lib/clients/http";
import { toastError } from "@/lib/toast-error";

const STOPPED_TEXT = "Stopped by you before the editor finished it";

type QueuedMessage = TextUIPart | GenerationRecap;

type SloppyControl = {
	send: (message: string) => void;
	queued: TextUIPart[];
	unqueue: (message: TextUIPart) => void;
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
	constructor(
		private readonly editor: Editor,
		options: HttpChatTransportInitOptions<SloppyMessage>,
	) {
		super(options);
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

export function SloppyProvider({ children }: { children: ReactNode }) {
	const projectId = useProjectId();
	const initialTranscript = useInitialTranscript();
	const editor = useSlateStatic();
	const queue = useGenerationQueue();
	const runTool = useAgentTools();
	const model = useDefaultModels().text;
	const effort = useProject((state) => state.effort);
	const turnPick = useRef<ModelRef & { effort: Effort }>(undefined);
	const turnAbort = useRef<AbortController>(undefined);
	// Not the SDK's status, which reads as ready between steps.
	const [loading, setLoading] = useState(false);
	// A store, because the SDK's callbacks need the live value.
	const [queuedMessages] = useState(() =>
		createStore<QueuedMessage[]>(() => []),
	);
	const queued = useStore(queuedMessages);

	const sendRecap = async (ids: string[]) => {
		const data = await queue.settled(ids);
		if (data.length === 0) return;
		queuedMessages.setState(
			(current) => [...current, { type: "data-recap", data }],
			true,
		);
	};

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
							messages,
							...picked,
						},
					};
				},
			}),
			sendAutomaticallyWhen: (options): boolean => {
				const readyForNextStep =
					!turnAbort.current?.signal.aborted &&
					lastAssistantMessageIsCompleteWithToolCalls(options);
				if (!readyForNextStep) return false;
				if (queuedMessages.getState().length === 0) return true;
				flushQueuedMessages();
				return false;
			},
			// Not awaited: the SDK awaits each call in turn, so this runs a step's calls together.
			onToolCall: ({ toolCall }) => {
				const signal = turnAbort.current?.signal;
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
					if (call.tool === "generate" && outcome.ok) {
						const { queued } =
							outcome.output as SloppyTools["generate"]["output"];
						void sendRecap(queued);
					}
				});
			},
			onFinish: ({ isAbort, isError, finishReason }) => {
				if (isAbort) return;
				if (isError) {
					turnAbort.current?.abort();
					setMessages((current) => settleUnansweredCalls(current));
					setLoading(false);
				} else if (finishReason !== "tool-calls") {
					setLoading(false);
					flushQueuedMessages();
				}
			},
			onError: (error) => toastError(error, "Sloppy could not finish that"),
			throttle: 50,
		});

	const flushQueuedMessages = useCallback(() => {
		const parts = queuedMessages.getState();
		if (parts.length === 0) return;
		queuedMessages.setState([], true);
		turnPick.current = { ...model, effort };
		turnAbort.current = new AbortController();
		setLoading(true);
		void sendMessage({ parts });
	}, [queuedMessages, sendMessage, model, effort]);

	useEffect(() => {
		const stoppedOrFailed = turnAbort.current?.signal.aborted;
		if (!loading && !stoppedOrFailed) flushQueuedMessages();
	}, [loading, queued, flushQueuedMessages]);

	useEffect(
		() => () => {
			turnAbort.current?.abort();
			void stop();
		},
		[stop],
	);

	const writingScript = hasPendingToolCall(messages, DRAFTING_TOOLS);
	const control = useMemo<SloppyControl>(
		() => ({
			send: (message) => {
				queuedMessages.setState(
					(current) => [...current, { type: "text", text: message }],
					true,
				);
				if (!loading) flushQueuedMessages();
			},
			queued: queued.filter(isTextUIPart),
			unqueue: (message) =>
				queuedMessages.setState((current) => without(current, message), true),
			stop: () => {
				turnAbort.current?.abort();
				setLoading(false);
				void stop();
				setMessages((current) => settleUnansweredCalls(current, STOPPED_TEXT));
				if (queued.some(isTextUIPart)) flushQueuedMessages();
			},
			loading,
			writingScript,
		}),
		[
			queuedMessages,
			queued,
			flushQueuedMessages,
			setLoading,
			setMessages,
			stop,
			loading,
			writingScript,
		],
	);

	return (
		<SloppyControlContext value={control}>
			<SloppyMessagesContext value={messages}>{children}</SloppyMessagesContext>
		</SloppyControlContext>
	);
}
