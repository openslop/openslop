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
import type { ElementState } from "@/lib/agent/element-state";
import {
	sloppyMetadataSchema,
	type QueuedPart,
	type SloppyMessage,
} from "@/lib/agent/types";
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

const MAX_TURNS_WITHOUT_USER = 10;

const STOPPED_TEXT = "Stopped by you before the editor finished it";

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

export function SloppyProvider({ children }: { children: ReactNode }) {
	const projectId = useProjectId();
	const initialTranscript = useInitialTranscript();
	const editor = useSlateStatic();
	const model = useDefaultModels().text;
	const effort = useProject((state) => state.effort);
	const turnPick = useRef<ModelRef & { effort: Effort }>(undefined);
	const turnAbort = useRef<AbortController>(undefined);
	// Not the SDK's status, which reads as ready between steps.
	const [loading, setLoading] = useState(false);
	// A store, because the SDK's callbacks need the live value.
	const [queuedParts] = useState(() => createStore<QueuedPart[]>(() => []));
	const queued = useStore(queuedParts);
	const turnsLeftWithoutUser = useRef(0);

	const enqueue = useCallback(
		(part: QueuedPart) =>
			queuedParts.setState((current) => [...current, part], true),
		[queuedParts],
	);
	const onGenerationSettled = useCallback(
		(data: ElementState[]) => enqueue({ type: "data-generation", data }),
		[enqueue],
	);
	const runTool = useAgentTools(onGenerationSettled);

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
				if (!canFlush()) return true;
				flushQueuedParts();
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
				});
			},
			onFinish: ({ isAbort, isError, finishReason }) => {
				if (isAbort) return;
				if (isError) {
					turnAbort.current?.abort();
					turnsLeftWithoutUser.current = 0;
					setMessages((current) => settleUnansweredCalls(current));
					setLoading(false);
				} else if (finishReason !== "tool-calls") {
					setLoading(false);
					flushQueuedParts();
				}
			},
			onError: (error) => toastError(error, "Sloppy could not finish that"),
			throttle: 50,
		});

	const canFlush = useCallback(() => {
		const parts = queuedParts.getState();
		return (
			parts.some(isTextUIPart) ||
			(parts.length > 0 && turnsLeftWithoutUser.current > 0)
		);
	}, [queuedParts]);

	const flushQueuedParts = useCallback(() => {
		if (!canFlush()) return;
		const parts = queuedParts.getState();
		turnsLeftWithoutUser.current = parts.some(isTextUIPart)
			? MAX_TURNS_WITHOUT_USER
			: turnsLeftWithoutUser.current - 1;
		queuedParts.setState([], true);
		turnPick.current = { ...model, effort };
		turnAbort.current = new AbortController();
		setLoading(true);
		void sendMessage({ parts });
	}, [canFlush, queuedParts, sendMessage, model, effort]);

	useEffect(() => {
		if (!loading && turnsLeftWithoutUser.current > 0) flushQueuedParts();
	}, [loading, queued, flushQueuedParts]);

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
				enqueue({ type: "text", text: message });
				if (!loading) flushQueuedParts();
			},
			queued: queued.filter(isTextUIPart),
			unqueue: (message) =>
				queuedParts.setState((current) => without(current, message), true),
			stop: () => {
				turnAbort.current?.abort();
				turnsLeftWithoutUser.current = 0;
				setLoading(false);
				void stop();
				setMessages((current) => settleUnansweredCalls(current, STOPPED_TEXT));
				flushQueuedParts();
			},
			loading,
			writingScript,
		}),
		[
			queuedParts,
			queued,
			enqueue,
			flushQueuedParts,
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
