import {
	consumeStream,
	convertToModelMessages,
	createUIMessageStreamResponse,
	pruneMessages,
	streamText,
	toUIMessageStream,
} from "ai";
import compact from "lodash/compact";
import keyBy from "lodash/keyBy";
import { nanoid } from "nanoid";
import { z } from "zod";
import { errorMessage } from "@/lib/errors";
import { sloppyInstructions } from "@/lib/agent/prompt";
import { toolCallsMade, pruneTranscript } from "@/lib/agent/messages";
import { repairToolCall } from "@/lib/agent/repair-tool-call";
import { turnTimer } from "@/lib/agent/step-runs";
import { SLOPPY_TOOLS } from "@/lib/agent/tools/registry";
import type { SloppyMessage } from "@/lib/agent/types";
import { EffortSchema } from "@/lib/connectors/llm/effort";
import type { Effort, ModelRef } from "@/lib/connectors/types";
import type { LLMProvider } from "@/lib/providers/llm/base";
import {
	findOrCreateConversation,
	listConversationMessages,
	saveConversationMessage,
} from "./conversations";
import { logger } from "./logger";
import { rowId } from "./request-schema-fields";

const MAX_TOOL_CALLS = 60;

export const agentTurnSchema = <TModel extends ModelRef>(
	model: z.ZodType<TModel>,
) =>
	z
		.object({
			projectId: rowId,
			messages: z.array(z.unknown()),
			messageIds: z.array(z.string()),
			effort: EffortSchema,
		})
		.and(model);

export type AgentTurnRequest = {
	projectId: string;
	userId: string;
	recordSpend: (costUsd: number) => Promise<unknown>;
	messages: SloppyMessage[];
	/** The conversation as the editor shows it, which leaves out a reply stopped before it appeared. */
	messageIds: string[];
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
	const [llm, conversationId] = await Promise.all([
		request.llm(),
		findOrCreateConversation(request.projectId, request.userId),
	]);
	const history = await listConversationMessages(conversationId);
	const incoming = request.messages.map((message) => ({
		...message,
		metadata: history.find((row) => row.id === message.id)?.metadata,
	}));
	const known = keyBy([...history, ...incoming], "id");
	const messages = compact(request.messageIds.map((id) => known[id]));
	// One at a time: rows read back in the order they were first saved.
	for (const message of incoming)
		await saveConversationMessage(conversationId, message);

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

	const timer = turnTimer(incoming.at(-1)?.metadata, receivedAt);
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
