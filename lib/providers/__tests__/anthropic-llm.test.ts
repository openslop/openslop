import { describe, expect, it, vi, beforeEach } from "vitest";
import type { LanguageModelV3CallOptions } from "@ai-sdk/provider";
import { generateText, tool, type ModelMessage } from "ai";
import { z } from "zod";
import { MockLanguageModelV3 } from "ai/test";

const { createAnthropic } = vi.hoisted(() => ({
	createAnthropic: vi.fn(() => () => model),
}));

vi.mock("@ai-sdk/anthropic", () => ({ createAnthropic }));
vi.mock("../resized-image", () => ({
	resizedImage: async (_provider: string, url: URL) =>
		new URL(url.href.replace("cdn.test", "small.test")),
}));

import { AnthropicLLM } from "../llm/anthropic";

const MODEL_ID = "claude-opus-5";

const model = new MockLanguageModelV3({
	modelId: MODEL_ID,
	// Matches what the real provider declares, so image URLs are passed through
	// rather than downloaded and inlined.
	supportedUrls: { "image/*": [/^https?:\/\/.*$/] },
});

const USAGE = {
	inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
	outputTokens: { total: 5, text: 5, reasoning: 0 },
};

const calls: LanguageModelV3CallOptions[] = [];

function respondWith(text: string) {
	model.doGenerate = async (options) => {
		calls.push(options);
		return {
			content: [{ type: "text" as const, text }],
			finishReason: { unified: "stop" as const, raw: "end_turn" },
			usage: USAGE,
			warnings: [],
		};
	};
}

describe("AnthropicLLM", () => {
	beforeEach(() => {
		calls.length = 0;
	});

	describe("cost", () => {
		it("prices cache reads at a tenth and cache writes at a quarter more", () => {
			const { costOf } = new AnthropicLLM("test-key").agentModel(MODEL_ID);

			const costUsd = costOf({
				inputTokens: 300,
				inputTokenDetails: {
					noCacheTokens: 100,
					cacheReadTokens: 100,
					cacheWriteTokens: 100,
				},
				outputTokens: 0,
				outputTokenDetails: { textTokens: 0, reasoningTokens: 0 },
				totalTokens: 300,
			});

			expect(costUsd).toBeCloseTo(((100 + 10 + 125) * 5) / 1_000_000);
		});

		it("prices Claude Opus 5.5 at its own rates, cache reads at a twentieth", () => {
			const { costOf } = new AnthropicLLM("test-key").agentModel(
				"claude-opus-5-5",
			);
			const million = (details: {
				noCacheTokens?: number;
				cacheReadTokens?: number;
				cacheWriteTokens?: number;
				outputTokens?: number;
			}) =>
				costOf({
					inputTokens: 1_000_000,
					inputTokenDetails: {
						noCacheTokens: details.noCacheTokens ?? 0,
						cacheReadTokens: details.cacheReadTokens ?? 0,
						cacheWriteTokens: details.cacheWriteTokens ?? 0,
					},
					outputTokens: details.outputTokens ?? 0,
					outputTokenDetails: { textTokens: 0, reasoningTokens: 0 },
					totalTokens: 1_000_000,
				});

			expect(million({ noCacheTokens: 1_000_000 })).toBeCloseTo(4);
			expect(million({ outputTokens: 1_000_000 })).toBeCloseTo(20);
			expect(million({ cacheReadTokens: 1_000_000 })).toBeCloseTo(0.2);
			expect(million({ cacheWriteTokens: 1_000_000 })).toBeCloseTo(5);
		});

		it("fails loudly for a model it has no price for", () => {
			const { costOf } = new AnthropicLLM("test-key").agentModel("custom");

			expect(() =>
				costOf({
					inputTokens: 0,
					inputTokenDetails: {
						noCacheTokens: 0,
						cacheReadTokens: 0,
						cacheWriteTokens: 0,
					},
					outputTokens: 0,
					outputTokenDetails: { textTokens: 0, reasoningTokens: 0 },
					totalTokens: 0,
				}),
			).toThrow('No price for Anthropic model "custom"');
		});
	});
});

describe("agentModel", () => {
	it("caches the prompt's last block and hands Sloppy the mark for its prefix", () => {
		const agent = new AnthropicLLM("test-key").agentModel(MODEL_ID);

		expect(agent.providerOptions.anthropic).toMatchObject({
			cacheControl: { type: "ephemeral" },
		});
		expect(agent.cachedPrefix).toEqual({
			anthropic: { cacheControl: { type: "ephemeral" } },
		});
	});

	it.each([
		[
			"claude-opus-5-5",
			{ type: "adaptive", display: "summarized" },
			{ effort: "medium" },
		],
		["claude-haiku-4-5-20251001", { type: "enabled" }, undefined],
	])(
		"asks %s for thinking the API takes on it",
		async (modelId, thinking, outputConfig) => {
			const { createAnthropic: realAnthropic } =
				await vi.importActual<typeof import("@ai-sdk/anthropic")>(
					"@ai-sdk/anthropic",
				);
			const sent: Record<string, unknown>[] = [];
			const fetch = async (_url: RequestInfo | URL, init?: RequestInit) => {
				sent.push(JSON.parse(String(init?.body)));
				return Response.json({
					id: "msg",
					type: "message",
					role: "assistant",
					model: modelId,
					content: [{ type: "text", text: "ok" }],
					stop_reason: "end_turn",
					usage: { input_tokens: 1, output_tokens: 1 },
				});
			};
			const { providerOptions } = new AnthropicLLM("test-key").agentModel(
				modelId,
			);

			await generateText({
				model: realAnthropic({ apiKey: "test-key", fetch })(modelId),
				prompt: "hi",
				reasoning: "medium",
				providerOptions,
			});

			expect(sent[0]?.thinking).toMatchObject(thinking);
			expect(sent[0]?.output_config).toEqual(outputConfig);
		},
	);

	const lookAt = (index: number, extension = "png"): ModelMessage[] => [
		{
			role: "assistant",
			content: [
				{
					type: "tool-call",
					toolCallId: `v${index}`,
					toolName: "view_result",
					input: {},
				},
			],
		},
		{
			role: "tool",
			content: [
				{
					type: "tool-result",
					toolCallId: `v${index}`,
					toolName: "view_result",
					output: {
						type: "content",
						value: [
							{
								type: "file",
								mediaType: "image",
								data: {
									type: "url",
									url: new URL(`https://cdn.test/${index}.${extension}`),
								},
							},
						],
					},
				},
			],
		},
	];

	const sendLooks = async (modelId: string, count: number) => {
		respondWith("ok");
		const { model } = new AnthropicLLM("test-key").agentModel(modelId);
		await generateText({
			model,
			messages: [
				{ role: "user", content: "look at all of them" },
				...Array.from({ length: count }, (_look, index) =>
					lookAt(index),
				).flat(),
			],
		});
		return JSON.stringify(calls.at(-1)?.prompt);
	};

	it.each([
		[20, "cdn.test"],
		[21, "small.test"],
	])("sends %i images from %s", async (count, host) => {
		const sent = await sendLooks(MODEL_ID, count);

		expect(sent.match(new RegExp(`https://${host}/`, "g"))).toHaveLength(count);
	});

	it("sends Claude an SVG as a raster copy, since it reads none", async () => {
		respondWith("ok");
		const { model } = new AnthropicLLM("test-key").agentModel(MODEL_ID);
		await generateText({
			model,
			messages: [
				{ role: "user", content: "look at the logo" },
				...lookAt(0, "svg"),
				...lookAt(1),
			],
		});
		const sent = JSON.stringify(calls.at(-1)?.prompt);

		expect(sent).toContain("https://small.test/0.svg");
		expect(sent).toContain("https://cdn.test/1.png");
	});

	it("drops the oldest images a batch at a time past the model's limit", async () => {
		const sent = await sendLooks("claude-haiku-4-5-20251001", 101);

		expect(sent.match(/"type":"file"/g)).toHaveLength(91);
		expect(sent).not.toContain("small.test/9.png");
		expect(sent).toContain("small.test/10.png");
		expect(sent).toContain("small.test/100.png");
	});

	it("gives a model it doesn't list the default image limit", async () => {
		const sent = await sendLooks("claude-next", 601);

		expect(sent.match(/"type":"file"/g)).toHaveLength(591);
	});

	it("runs strict only the tools whose schema it can compile", async () => {
		respondWith("ok");
		const { model } = new AnthropicLLM("test-key").agentModel(MODEL_ID);
		await generateText({
			model,
			prompt: "hi",
			tools: {
				set_title: tool({ inputSchema: z.object({ title: z.string() }) }),
				name_scene: tool({
					inputSchema: z.object({ name: z.string().min(1) }),
				}),
				tag: tool({
					inputSchema: z.object({ tags: z.record(z.string(), z.string()) }),
				}),
			},
		});

		expect(
			calls.at(-1)?.tools?.map((sent) => [sent.name, "strict" in sent]),
		).toEqual([
			["set_title", true],
			["name_scene", false],
			["tag", false],
		]);
	});
});
