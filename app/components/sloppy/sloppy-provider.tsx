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
	INPUT_CHANGING_TOOLS,
	SCRIPT_STREAM_FIELDS,
	type AgentToolName,
} from "@/lib/agent/tools/registry";
import { useAgentTools } from "@/lib/agent/tools/use-agent-tools";
import {
	useAutoGenerate,
	useRequeueStaleResults,
} from "@/lib/generation/use-auto-generate";
import { createRequiredContext } from "@/lib/components/create-required-context";
import {
	createScriptSink,
	type OnElementComplete,
} from "@/lib/script/script-writer";
import {
	useProjectId,
	useInitialTranscript,
} from "@/lib/project/project-provider";
import { fetchOrThrow } from "@/lib/clients/http";
import { toastError } from "@/lib/toast-error";

const STOPPED_TEXT = "Stopped by you before the editor finished it";

type SloppyControl = {
	send: (message: string) => void;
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

/** Writes each script-streaming call onto the canvas while its OSML is still streaming in, handing on each element it finishes. */
class SloppyTransport extends DefaultChatTransport<SloppyMessage> {
	private readonly editor: Editor;
	private readonly onComplete: OnElementComplete;

	constructor(
		editor: Editor,
		onComplete: OnElementComplete,
		options: HttpChatTransportInitOptions<SloppyMessage>,
	) {
		super(options);
		this.editor = editor;
		this.onComplete = onComplete;
	}

	protected processResponseStream(stream: ReadableStream<Uint8Array>) {
		return super
			.processResponseStream(stream)
			.pipeThrough(
				tapToolInputText(SCRIPT_STREAM_FIELDS, () =>
					createScriptSink(this.editor, this.onComplete),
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
	const initialTranscript = useInitialTranscript();
	const editor = useSlateStatic();
	const runTool = useAgentTools();
	const autoGenerate = useAutoGenerate();
	useRequeueStaleResults();
	const changedInputs = useRef(false);
	const model = useDefaultModels().llm;
	const effort = useProject((state) => state.effort);
	const turnPick = useRef<ModelRef & { effort: Effort }>(undefined);
	// A stopped or failed turn drops the output of a tool call still in flight
	const turn = useRef<AbortController>(undefined);
	// Between steps the SDK reads as ready, with every call answered, until it sends the next one.
	const [loading, setLoading] = useState(false);

	const { messages, sendMessage, setMessages, stop, addToolOutput } =
		useChat<SloppyMessage>({
			messages: initialTranscript,
			messageMetadataSchema: sloppyMetadataSchema,
			// eslint-disable-next-line react-hooks/refs -- the SDK calls this per request, not per render
			transport: new SloppyTransport(editor, (id) => autoGenerate([id]), {
				fetch: fetchOrThrow,
				prepareSendMessagesRequest: ({ messages, body }) => {
					const picked = turnPick.current ?? { ...model, effort };
					return {
						api: `${apiPrefixFor(picked.provider)}/agent`,
						body: {
							...body,
							projectId,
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
				if (INPUT_CHANGING_TOOLS.has(toolCall.toolName))
					changedInputs.current = true;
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
				if (broken || finishReason !== "tool-calls") {
					setLoading(false);
					if (!broken && changedInputs.current) autoGenerate();
					changedInputs.current = false;
				}
			},
			onError: (error) => toastError(error, "Sloppy could not finish that"),
			throttle: 50,
		});

	const writingScript = hasPendingToolCall(messages, DRAFTING_TOOLS);
	const control = useMemo<SloppyControl>(
		() => ({
			send: (message) => {
				turnPick.current = { ...model, effort };
				changedInputs.current = false;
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
			loading,
			writingScript,
		}),
		[sendMessage, setMessages, stop, loading, writingScript, model, effort],
	);

	return (
		<SloppyControlContext value={control}>
			<SloppyMessagesContext value={messages}>{children}</SloppyMessagesContext>
		</SloppyControlContext>
	);
}
