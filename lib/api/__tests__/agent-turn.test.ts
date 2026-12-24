import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
	LanguageModelV3CallOptions,
	LanguageModelV3StreamPart,
	SharedV3ProviderOptions,
} from "@ai-sdk/provider";
import { MockLanguageModelV3, simulateReadableStream } from "ai/test";
import type { SloppyMessage, SloppyMetadata } from "@/lib/agent/types";

const { conversations, provider, recordSpend } = vi.hoisted(() => ({
	conversations: {
		findOrCreateConversation: vi.fn(
			async (_projectId: string, _userId: string) => "conv-1",
		),
		listConversationMessages: vi.fn(
			async (_id: string): Promise<unknown[]> => [],
		),
		saveConversationMessage: vi.fn(
			async (_id: string, _message: unknown) => {},
		),
	},
	provider: { agentModel: vi.fn() },
	recordSpend: vi.fn(async (_costUsd: number) => {}),
}));

vi.mock("../conversations", () => conversations);

import type { Effort } from "@/lib/connectors/types";
import type { LLMProvider } from "@/lib/providers/llm/base";
import { streamAgentTurn } from "../agent-turn";
import { logger } from "../logger";

const USAGE = {
	inputTokens: { total: 12, noCache: 12, cacheRead: 0, cacheWrite: 0 },
	outputTokens: { total: 7, text: 7, reasoning: 0 },
};

const finish: LanguageModelV3StreamPart = {
	type: "finish",
	finishReason: { unified: "stop", raw: "end_turn" },
	usage: USAGE,
};

const TEXT_TURN: LanguageModelV3StreamPart[] = [
	{ type: "stream-start", warnings: [] },
	{ type: "text-start", id: "t0" },
	{ type: "text-delta", id: "t0", delta: "on it" },
	{ type: "text-end", id: "t0" },
	finish,
];

const asked = (text: string): SloppyMessage => ({
	id: `m-user-${text}`,
	role: "user",
	parts: [{ type: "text", text }],
});

// The SDK frames its own stream, and closes it with a [DONE] that is not JSON.
async function chunksOf(response: Response) {
	const body = await response.text();
	return body
		.split("\n\n")
		.flatMap((frame) => (frame.startsWith("data: ") ? [frame.slice(6)] : []))
		.filter((data) => data !== "[DONE]")
		.map(
			(data) => JSON.parse(data) as { type: string } & Record<string, unknown>,
		);
}

let calls: LanguageModelV3CallOptions[] = [];

async function startTurn(
	chunks: LanguageModelV3StreamPart[],
	options: {
		messages?: SloppyMessage[];
		shownMessageIds?: string[];
		model?: string;
		effort?: Effort;
		history?: SloppyMessage[];
		cachedPrefix?: SharedV3ProviderOptions;
	} = {},
) {
	if (options.history) {
		conversations.listConversationMessages.mockResolvedValue(options.history);
	}
	provider.agentModel.mockReturnValue({
		model: new MockLanguageModelV3({
			doStream: async (call) => {
				calls.push(call);
				return {
					stream: simulateReadableStream({ chunks, chunkDelayInMs: 0 }),
				};
			},
		}),
		providerOptions: {},
		cachedPrefix: options.cachedPrefix ?? {},
		costOf: () => 0.42,
	});

	const messages = options.messages ?? [asked("make it shorter")];
	return streamAgentTurn({
		projectId: "p1",
		userId: "u1",
		recordSpend,
		messages,
		shownMessageIds:
			options.shownMessageIds ??
			[...(options.history ?? []), ...messages].map(({ id }) => id),
		model: options.model ?? "claude-opus-5",
		effort: options.effort ?? "medium",
		llm: async () => provider as unknown as LLMProvider,
	});
}

async function runTurn(...args: Parameters<typeof startTurn>) {
	return chunksOf(await startTurn(...args));
}

const finished = (chunks: Record<string, unknown>[]) =>
	chunks.at(-1)?.messageMetadata as Required<SloppyMetadata>;

const finishSeconds = (chunks: Record<string, unknown>[]) => {
	const { startedAt, endedAt } = finished(chunks);
	return (endedAt - startedAt) / 1000;
};

const saved = (call: number) =>
	conversations.saveConversationMessage.mock.calls[call][1] as SloppyMessage;

beforeEach(() => {
	calls = [];
	conversations.listConversationMessages.mockResolvedValue([]);
});

describe("streamAgentTurn", () => {
	it("asks the model to think at the level its pick names", async () => {
		await runTurn(TEXT_TURN, { effort: "xhigh" });

		expect(calls[0]).toMatchObject({ reasoning: "xhigh" });
	});

	it("records what came in before asking the model", async () => {
		await runTurn(TEXT_TURN);

		expect(saved(0)).toMatchObject({
			role: "user",
			parts: [{ type: "text", text: "make it shorter" }],
		});
	});

	it("streams the reply and finishes", async () => {
		const chunks = await runTurn(TEXT_TURN);

		expect(chunks).toContainEqual(
			expect.objectContaining({ type: "text-delta", delta: "on it" }),
		);
		expect(chunks.at(-1)).toMatchObject({ type: "finish" });
	});

	it("records what the model says the turn cost", async () => {
		await runTurn(TEXT_TURN);

		expect(recordSpend).toHaveBeenCalledWith(0.42);
	});

	it("records the cost of a step the editor stopped reading", async () => {
		const response = await startTurn(TEXT_TURN);
		await response.body?.cancel();

		await vi.waitFor(() => expect(recordSpend).toHaveBeenCalledWith(0.42));
	});

	it("logs a cost it could not record", async () => {
		const error = vi.spyOn(logger, "error").mockImplementation(() => {});
		recordSpend.mockRejectedValueOnce(new Error("insert failed"));

		await runTurn(TEXT_TURN);

		await vi.waitFor(() =>
			expect(error).toHaveBeenCalledWith(
				new Error("insert failed"),
				"Sloppy turn spend",
			),
		);
	});

	it("hands the editor a model failure as its message, and logs the whole error", async () => {
		const error = vi.spyOn(logger, "error").mockImplementation(() => {});
		const failure = new Error("model overloaded");

		const chunks = await runTurn([
			{ type: "stream-start", warnings: [] },
			{ type: "error", error: failure },
		]);

		expect(chunks).toContainEqual({
			type: "error",
			errorText: "model overloaded",
		});
		expect(error).toHaveBeenCalledOnce();
		expect(error).toHaveBeenCalledWith(failure, "Sloppy turn");
	});

	it("stores the assistant message the step produced", async () => {
		await runTurn(TEXT_TURN);

		expect(saved(1)).toMatchObject({
			role: "assistant",
			parts: [{ type: "step-start" }, { type: "text", text: "on it" }],
		});
	});

	describe("when a reply the user stopped was saved anyway", () => {
		const stopped: SloppyMessage = {
			id: "m-stopped",
			role: "assistant",
			parts: [{ type: "text", text: "never mind" }],
		};

		it("asks the model only what the editor shows, in its order", async () => {
			const messages = [asked("make it shorter"), asked("add a cat")];

			await runTurn(TEXT_TURN, {
				history: [messages[0], stopped],
				messages,
				shownMessageIds: messages.map(({ id }) => id),
			});

			expect(calls[0].prompt.slice(1)).toMatchObject([
				{ role: "user", content: [{ text: "make it shorter" }] },
				{ role: "user", content: [{ text: "add a cat" }] },
			]);
		});

		it("continues the step it was sent", async () => {
			const answered: SloppyMessage = {
				id: "m-step",
				role: "assistant",
				parts: [
					{
						type: "tool-read_script",
						toolCallId: "call-1",
						state: "output-available",
						input: {},
						output: "the script",
					},
				],
			};
			const question = asked("make it shorter");

			await runTurn(TEXT_TURN, {
				history: [question, answered, stopped],
				messages: [answered],
				shownMessageIds: [question.id, answered.id],
			});

			expect(calls[0].prompt.at(-1)).toMatchObject({ role: "tool" });
			expect(saved(1)).toMatchObject({ id: "m-step" });
		});
	});

	// A call answered with an error is what sends the model back round to retry.
	it("hands a call it could not read back as that call's own failure", async () => {
		const chunks = await runTurn([
			{ type: "stream-start", warnings: [] },
			{
				type: "tool-call",
				toolCallId: "call-1",
				toolName: "set_title",
				input: '{"title": <parameter name="title">Moon Cat}',
			},
			{ ...finish, finishReason: { unified: "tool-calls", raw: "tool_use" } },
		]);

		expect(chunks).toContainEqual(
			expect.objectContaining({
				type: "tool-input-error",
				toolCallId: "call-1",
				toolName: "set_title",
			}),
		);
		expect(chunks.map((chunk) => chunk.type)).not.toContain("error");
	});

	it("runs a call whose input had one stray closing brace", async () => {
		const chunks = await runTurn([
			{ type: "stream-start", warnings: [] },
			{
				type: "tool-call",
				toolCallId: "call-1",
				toolName: "edit_script",
				input: '{"ops":[{"op":"remove","id":"n1"}}]}',
			},
			{ ...finish, finishReason: { unified: "tool-calls", raw: "tool_use" } },
		]);

		expect(chunks).toContainEqual(
			expect.objectContaining({
				type: "tool-input-available",
				toolCallId: "call-1",
				input: { ops: [{ op: "remove", id: "n1" }] },
			}),
		);
		expect(chunks.map((chunk) => chunk.type)).not.toContain("tool-input-error");
	});

	it("logs input the model will retry as a warning naming the tool", async () => {
		const warn = vi.spyOn(logger, "warn").mockImplementation(() => {});
		const error = vi.spyOn(logger, "error").mockImplementation(() => {});

		await runTurn([
			{ type: "stream-start", warnings: [] },
			{
				type: "tool-call",
				toolCallId: "call-1",
				toolName: "set_title",
				input: JSON.stringify({ title: 3 }),
			},
			{ ...finish, finishReason: { unified: "tool-calls", raw: "tool_use" } },
		]);

		expect(warn).toHaveBeenCalledWith(
			expect.objectContaining({ toolName: "set_title" }),
			"Sloppy made an invalid set_title call",
		);
		expect(error).not.toHaveBeenCalled();
	});

	it("surfaces a tool call for the editor to run", async () => {
		const chunks = await runTurn([
			{ type: "stream-start", warnings: [] },
			{
				type: "tool-call",
				toolCallId: "call-1",
				toolName: "edit_script",
				input: JSON.stringify({ ops: [{ op: "remove", id: "n1" }] }),
			},
			{ ...finish, finishReason: { unified: "tool-calls", raw: "tool_use" } },
		]);

		expect(chunks).toContainEqual(
			expect.objectContaining({
				type: "tool-input-available",
				toolCallId: "call-1",
				toolName: "edit_script",
				input: { ops: [{ op: "remove", id: "n1" }] },
			}),
		);
	});
});

describe("a turn that takes more than one step", () => {
	const reading = (toolCallId: string, output: string) =>
		({
			type: "tool-read_script",
			toolCallId,
			state: "output-available",
			input: {},
			output,
		}) as const;

	/** What the editor sends back: the same message, carrying no metadata of its own. */
	const answered = (...parts: SloppyMessage["parts"]): SloppyMessage => ({
		id: "m-agent",
		role: "assistant",
		parts,
	});

	/** What the server stored for the steps before this one. */
	const recorded = (
		metadata: SloppyMessage["metadata"],
		...parts: SloppyMessage["parts"]
	): SloppyMessage[] => [
		asked("make it shorter"),
		{ id: "m-agent", role: "assistant", metadata, parts },
	];

	const spent = { startedAt: Date.now() - 3000 };

	it("times the turn from when it began, across steps", async () => {
		const chunks = await runTurn(TEXT_TURN, {
			messages: [answered(reading("call-1", "the script"))],
			history: recorded(spent, reading("call-1", "the script")),
		});

		expect(finishSeconds(chunks)).toBeGreaterThanOrEqual(3);
	});

	it("keeps timing the run of steps the editor just answered", async () => {
		const chunks = await runTurn(TEXT_TURN, {
			messages: [answered(reading("call-1", "the script"))],
			history: recorded(
				{ ...spent, runs: [{ startedAt: Date.now() - 5000 }] },
				reading("call-1", "the script"),
			),
		});

		const [run, ...rest] = finished(chunks).runs;
		expect(rest).toEqual([]);
		expect((run?.endedAt ?? 0) - (run?.startedAt ?? 0)).toBeGreaterThanOrEqual(
			5000,
		);
	});

	it("saves the answered step before the message added on top of it, and shows the model both", async () => {
		const step = answered(reading("call-1", "the script"));
		await runTurn(TEXT_TURN, {
			messages: [step, asked("and add a cat")],
			history: recorded(spent),
		});

		expect(saved(0)).toEqual({ ...step, metadata: spent });
		expect(saved(1)).toMatchObject(asked("and add a cat"));
		const sent = JSON.stringify(calls[0].prompt);
		expect(sent).toContain("the script");
		expect(sent).toContain("and add a cat");
	});

	it("runs the model the step was sent with", async () => {
		await runTurn(TEXT_TURN, {
			messages: [answered(reading("call-1", "the script"))],
			history: recorded(spent, reading("call-1", "the script")),
			model: "claude-haiku-4-5-20251001",
		});

		expect(provider.agentModel).toHaveBeenCalledWith(
			"claude-haiku-4-5-20251001",
		);
	});

	it("does not take when the turn began from the editor", async () => {
		const claimed: SloppyMessage = {
			...answered(reading("call-1", "the script")),
			metadata: { startedAt: 0 },
		};
		const chunks = await runTurn(TEXT_TURN, {
			messages: [claimed],
			history: recorded(spent, reading("call-1", "the script")),
		});

		expect(finishSeconds(chunks)).toBeLessThan(9999);
	});

	it("keeps every tool on offer for the rest of the turn", async () => {
		await runTurn(TEXT_TURN, {
			messages: [answered(reading("call-1", "the script"))],
		});

		const offered = calls[0].tools?.map((tool) => tool.name);
		expect(offered).toContain("read_script");
		expect(offered).toContain("write_script");
	});

	it("keeps offering the tools while the turn is within its budget", async () => {
		await runTurn(TEXT_TURN, {
			messages: [answered(reading("call-1", "the script"))],
		});

		expect(calls[0].toolChoice).toEqual({ type: "auto" });
	});

	it("withdraws the tools once the turn has spent its budget", async () => {
		await runTurn(TEXT_TURN, {
			messages: [
				answered(
					...Array.from({ length: 60 }, (_part, index) =>
						reading(`call-${index}`, "the script"),
					),
				),
			],
		});

		expect(calls[0].toolChoice).toEqual({ type: "none" });
	});

	it("keeps every reading the turn in flight has taken", async () => {
		await runTurn(TEXT_TURN, {
			messages: [
				answered(
					{ type: "step-start" },
					reading("call-1", "the script as it was"),
					{ type: "step-start" },
					reading("call-2", "the script as it stands"),
				),
			],
		});

		const sent = JSON.stringify(calls[0].prompt);
		expect(sent).toContain("the script as it was");
		expect(sent).toContain("the script as it stands");
	});

	it("keeps only the latest reading of turns that have already finished", async () => {
		await runTurn(TEXT_TURN, {
			messages: [asked("now make it longer")],
			history: recorded(
				spent,
				reading("call-1", "an older script"),
				reading("call-2", "a script from last turn"),
				{ type: "step-start" },
				{ type: "text", text: "done boss" },
			),
		});

		const sent = JSON.stringify(calls[0].prompt);
		expect(sent).not.toContain("an older script");
		expect(sent).toContain("a script from last turn");
	});
});

describe("prompt caching", () => {
	const MARK = { anthropic: { cacheControl: { type: "ephemeral" } } };

	it("sends the standing instructions as one system block, marked as a cached prefix", async () => {
		await runTurn(TEXT_TURN, { cachedPrefix: MARK });

		const [standing, next] = calls[0].prompt;
		expect(standing).toMatchObject({ role: "system", providerOptions: MARK });
		expect(next?.role).toBe("user");
	});
});
