import {
	consumeStream,
	convertToModelMessages,
	createUIMessageStreamResponse,
	pruneMessages,
	streamText,
	toUIMessageStream,
} from "ai";
import { nanoid } from "nanoid";
import { z } from "zod";
import { errorMessage } from "@/lib/errors";
import { sloppyInstructions } from "@/lib/agent/prompt";
import {
	toolCallsMade,
	upsertMessage,
	pruneTranscript,
} from "@/lib/agent/messages";
import { repairToolCall } from "@/lib/agent/repair-tool-call";
import { turnTimer } from "@/lib/agent/step-runs";
import { SLOPPY_TOOLS } from "@/lib/agent/tools/registry";
import type { SloppyMessage } from "@/lib/agent/types";
import { EffortSchema } from "@/lib/connectors/llm/effort";
import type { Effort, ModelRef } from "@/lib/connectors/types";
import type { LLMProvider } from "@/lib/providers/llm/base";
import {
	listConversationMessages,
	openConversation,
	saveConversationMessage,
} from "./conversations";
import { logger } from "./logger";
import { notFound } from "./response";
import { rowId } from "./request-schema-fields";

const MAX_TOOL_CALLS = 60;

export const agentTurnSchema = <TModel extends ModelRef>(
	model: z.ZodType<TModel>,
) =>
	z
		.object({
			projectId: rowId,
			conversationId: z.uuid(),
			message: z.unknown(),
			effort: EffortSchema,
		})
		.and(model);

export type AgentTurnRequest = {
	projectId: string;
	conversationId: string;
	userId: string;
	recordSpend: (costUsd: number) => Promise<unknown>;
	message: SloppyMessage;
	model: string;
	effort: Effort;
	llm: () => Promise<LLMProvider>;
};

/**
 * One step of a turn: the model runs until it calls a tool, and the editor comes
 * back with the result as the next request. The round trip is the loop.
 */
export async function streamAgentTurn(
	request: AgentTurnRequest,
): Promise<Response> {
	const receivedAt = Date.now();
	// Reading the key this turn runs on depends on nothing else here, and would
	// otherwise sit in front of the first token.
	const { conversationId } = request;
	const [llm, opened] = await Promise.all([
		request.llm(),
		openConversation(conversationId, request.projectId, request.userId),
	]);
	if (!opened) return notFound();
	const history = await listConversationMessages(conversationId);
	const stored = history.find((row) => row.id === request.message.id);
	const incoming: SloppyMessage = {
		...request.message,
		metadata: stored?.metadata,
	};
	const messages = upsertMessage(history, incoming);
	await saveConversationMessage(conversationId, incoming);

	const { model, providerOptions, cachedPrefix, costOf } = llm.agentModel(
		request.model,
	);

	const modelMessages = pruneMessages({
		messages: pruneTranscript(
			await convertToModelMessages(messages, {
				tools: SLOPPY_TOOLS,
				ignoreIncompleteToolCalls: true,
			}),
		),
		emptyMessages: "remove",
	});

	const timer = turnTimer(incoming, receivedAt);
	const result = streamText({
		model,
		instructions: sloppyInstructions(cachedPrefix),
		messages: modelMessages,
		tools: SLOPPY_TOOLS,
		reasoning: request.effort,
		repairToolCall,
		// Withdrawing the tools is what ends a runaway turn: the model has nothing
		// left to call, so it answers the user instead of looping again.
		toolChoice: toolCallsMade(messages) >= MAX_TOOL_CALLS ? "none" : "auto",
		providerOptions,
		onError: ({ error }) => logger.error(error, "Sloppy turn"),
		onStepEnd: ({ dynamicToolCalls }) => {
			for (const call of dynamicToolCalls.filter(({ invalid }) => invalid)) {
				logger.warn(call.error, `Sloppy made an invalid ${call.toolName} call`);
			}
		},
		onEnd: async ({ usage }) => {
			logger.info({ usage }, "Sloppy turn usage");
			// The SDK drops anything a callback throws, so a lost ledger row has to be logged here.
			await request
				.recordSpend(costOf(usage))
				.catch((error) => logger.error(error, "Sloppy turn spend"));
		},
	});

	return createUIMessageStreamResponse({
		stream: toUIMessageStream<typeof SLOPPY_TOOLS, SloppyMessage>({
			stream: result.stream,
			tools: SLOPPY_TOOLS,
			originalMessages: messages,
			generateMessageId: nanoid,
			messageMetadata: ({ part }) => timer.onPart(part.type, Date.now()),
			onEnd: ({ responseMessage }) =>
				saveConversationMessage(conversationId, responseMessage),
			onError: errorMessage,
		}),
		consumeSseStream: consumeStream,
	});
}
