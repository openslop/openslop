"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import {
	DefaultChatTransport,
	lastAssistantMessageIsCompleteWithToolCalls,
	type HttpChatTransportInitOptions,
} from "ai";
import { useChat } from "@ai-sdk/react";
import type { Editor } from "slate";
import { useSlateStatic } from "slate-react";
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
 * answers with text instead of another call.
 */
export function SloppyProvider({ children }: { children: ReactNode }) {
	const projectId = useProjectId();
	const initialConversation = useInitialConversation();
	const [conversation, setConversation] = useState(initialConversation);
	const editor = useSlateStatic();
	const runTool = useAgentTools();
	const model = useDefaultModels().llm;
	const effort = useProject((state) => state.effort);
	const turnPick = useRef<ModelRef & { effort: Effort }>(undefined);
	// A stopped or failed turn drops the output of a tool call still in flight
	const turn = useRef<AbortController>(undefined);
	// Between steps the SDK reads as ready, with every call answered, until it sends the next one.
	const [loading, setLoading] = useState(false);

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
							message: messages.at(-1),
							...picked,
						},
					};
				},
			}),
			sendAutomaticallyWhen: (options) =>
				!turn.current?.signal.aborted &&
				lastAssistantMessageIsCompleteWithToolCalls(options),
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
				const broken = isAbort || isDisconnect || isError;
				if (broken) {
					turn.current?.abort();
					setMessages((current) => settleUnansweredCalls(current));
				}
				if (broken || finishReason !== "tool-calls") setLoading(false);
			},
			onError: (error) => toastError(error, "Sloppy could not finish that"),
			throttle: 50,
		});

	const writingScript = hasPendingToolCall(messages, DRAFTING_TOOLS);
	const control = useMemo<SloppyControl>(
		() => ({
			send: (message) => {
				turnPick.current = { ...model, effort };
				turn.current = new AbortController();
				setLoading(true);
				void sendMessage({ text: message });
			},
			stop: () => {
				turn.current?.abort();
				setLoading(false);
				void stop();
				setMessages((current) => settleUnansweredCalls(current, STOPPED_TEXT));
			},
			newConversation: () => {
				if (loading) return;
				setConversation({ id: crypto.randomUUID(), messages: [] });
			},
			conversationId: conversation.id,
			loading,
			writingScript,
		}),
		[
			sendMessage,
			setMessages,
			stop,
			loading,
			writingScript,
			model,
			effort,
			conversation.id,
		],
	);

	return (
		<SloppyControlContext value={control}>
			<SloppyMessagesContext value={messages}>{children}</SloppyMessagesContext>
		</SloppyControlContext>
	);
}
