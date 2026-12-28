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
	lastAssistantMessageIsCompleteWithToolCalls,
	type FinishReason,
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
import { sloppyMetadataSchema, type SloppyMessage } from "@/lib/agent/types";
import {
	DRAFTING_TOOLS,
	SCRIPT_STREAM_FIELDS,
	type AgentToolName,
} from "@/lib/agent/tools/registry";
import { useAgentTools } from "@/lib/agent/tools/use-agent-tools";
import { until } from "@/lib/store/until";
import { createRequiredContext } from "@/lib/components/create-required-context";
import { createScriptSink } from "@/lib/script/script-writer";
import {
	useProjectId,
	useInitialConversation,
} from "@/lib/project/project-provider";
import { fetchOrThrow } from "@/lib/clients/http";
import { toastError } from "@/lib/toast-error";

const STOPPED_TEXT = "Stopped by you before the editor finished it";

type SloppyControl = {
	send: (message: string) => void;
	queued: TextUIPart[];
	unqueue: (message: TextUIPart) => void;
	stop: () => void;
	/** Starts over in an empty conversation; the old one stays saved. */
	newConversation: () => void;
	conversationId: string;
	loading: boolean;
	writingScript: boolean;
};

// Split by update frequency: only the transcript changes per streamed token.
const [SloppyMessagesContext, useSloppyMessages] =
	createRequiredContext<SloppyMessage[]>("SloppyProvider");
const [SloppyControlContext, useSloppy] =
	createRequiredContext<SloppyControl>("SloppyProvider");

export { useSloppyMessages, useSloppy };

const UNFINISHED = "Sloppy could not finish that";

/** Endings the SDK reports as a normal finish, though the reply is missing or incomplete. */
const CUT_SHORT: Partial<Record<FinishReason, string>> = {
	"content-filter": "the model declined to answer",
	length: "the model reached its length limit",
};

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
	const initialConversation = useInitialConversation();
	const [conversation, setConversation] = useState(initialConversation);
	const editor = useSlateStatic();
	const runTool = useAgentTools();
	const model = useDefaultModels().text;
	const effort = useProject((state) => state.effort);
	const turnPick = useRef<ModelRef & { effort: Effort }>(undefined);
	const turnAbort = useRef<AbortController>(undefined);
	// Not the SDK's status, which reads as ready between steps.
	const [loading, setLoading] = useState(false);
	// A store, because the SDK's callbacks need the live value.
	const [queuedMessages] = useState(() => createStore<TextUIPart[]>(() => []));
	const queued = useStore(queuedMessages);

	const { messages, sendMessage, setMessages, stop, addToolOutput } =
		useChat<SloppyMessage>({
			id: conversation.id,
			messages: conversation.messages,
			messageMetadataSchema: sloppyMetadataSchema,
			// eslint-disable-next-line react-hooks/refs -- the SDK calls this per request, not per render
			transport: new SloppyTransport(editor, {
				fetch: fetchOrThrow,
				prepareSendMessagesRequest: ({ id, messages, body }) => {
					const picked = turnPick.current ?? { ...model, effort };
					return {
						api: `${apiPrefixFor(picked.provider)}/agent`,
						body: {
							...body,
							projectId,
							conversationId: id,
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
				void runTool(toolCall, () =>
					until(queuedMessages, (queue) => queue.getState().length > 0),
				).then((outcome) => {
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
			onFinish: ({ isAbort, isError, finishReason }) => {
				if (isAbort) return;
				const cutShort = finishReason && CUT_SHORT[finishReason];
				if (cutShort) toastError(cutShort, UNFINISHED);
				if (isError || cutShort) {
					turnAbort.current?.abort();
					setMessages((current) => settleUnansweredCalls(current));
					setLoading(false);
				} else if (finishReason !== "tool-calls") {
					setLoading(false);
					flushQueuedMessages();
				}
			},
			onError: (error) => toastError(error, UNFINISHED),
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
			queued,
			unqueue: (message) =>
				queuedMessages.setState((current) => without(current, message), true),
			stop: () => {
				turnAbort.current?.abort();
				setLoading(false);
				void stop();
				setMessages((current) => settleUnansweredCalls(current, STOPPED_TEXT));
				flushQueuedMessages();
			},
			newConversation: () => {
				if (loading) return;
				queuedMessages.setState([], true);
				setConversation({ id: crypto.randomUUID(), messages: [] });
			},
			conversationId: conversation.id,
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
			conversation.id,
		],
	);

	return (
		<SloppyControlContext value={control}>
			<SloppyMessagesContext value={messages}>{children}</SloppyMessagesContext>
		</SloppyControlContext>
	);
}
