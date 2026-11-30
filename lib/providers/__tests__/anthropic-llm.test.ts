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

const firstCall = () => calls[0];
const userContent = () => firstCall().prompt.at(-1)?.content;

describe("AnthropicLLM", () => {
	beforeEach(() => {
		calls.length = 0;
	});

	describe("generate", () => {
		it("returns text and usage with defaults", async () => {
			respondWith("Hello world");

			const provider = new AnthropicLLM("test-key");
			const result = await provider.generate({ prompt: "hi", model: MODEL_ID });

			expect(result.output).toEqual({
				text: "Hello world",
				model: "claude-opus-5",
				usage: { inputTokens: 10, outputTokens: 5 },
			});
			expect(createAnthropic).toHaveBeenCalledWith({ apiKey: "test-key" });
			expect(firstCall().maxOutputTokens).toBe(65536);
			expect(userContent()).toEqual([{ type: "text", text: "hi" }]);
		});

		it("asks for summarized thinking, so thoughts are not empty", async () => {
			respondWith("ok");

			await new AnthropicLLM("test-key").generate({
				prompt: "hi",
				model: MODEL_ID,
			});

			expect(firstCall().providerOptions?.anthropic).toEqual({
				thinking: { type: "adaptive", display: "summarized" },
				effort: "high",
			});
		});

		it("passes custom params", async () => {
			respondWith("ok");

			await new AnthropicLLM("test-key").generate({
				prompt: "test",
				model: MODEL_ID,
				systemPrompt: "You are helpful",
				maxTokens: 100,
				thinkingLevel: "low",
			});

			expect(firstCall().maxOutputTokens).toBe(100);
			expect(firstCall().prompt[0]).toEqual({
				role: "system",
				content: "You are helpful",
				providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
			});
			expect(firstCall().providerOptions?.anthropic).toMatchObject({
				effort: "low",
			});
		});

		it("drops temperature, which Claude rejects", async () => {
			respondWith("ok");

			await new AnthropicLLM("test-key").generate({
				prompt: "hi",
				model: MODEL_ID,
				temperature: 0.5,
			});

			expect(firstCall().temperature).toBeUndefined();
		});

		it("includes reference images before the text", async () => {
			respondWith("ok");

			await new AnthropicLLM("test-key").generate({
				prompt: "describe",
				model: MODEL_ID,
				referenceImages: ["https://a/1.jpg", "https://a/2.jpg"],
			});

			expect(userContent()).toMatchObject([
				{
					type: "file",
					mediaType: "image/*",
					data: { url: new URL("https://a/1.jpg") },
				},
				{
					type: "file",
					mediaType: "image/*",
					data: { url: new URL("https://a/2.jpg") },
				},
				{ type: "text", text: "describe" },
			]);
		});

		it("converts base64 data URI reference images", async () => {
			respondWith("ok");

			await new AnthropicLLM("test-key").generate({
				prompt: "describe",
				model: MODEL_ID,
				referenceImages: ["data:image/png;base64,iVBORw0KGgo="],
			});

			expect(userContent()).toMatchObject([
				{ type: "file", mediaType: "image/png" },
				{ type: "text", text: "describe" },
			]);
		});

		it("rejects reference images that are neither URLs nor base64 data URIs", async () => {
			respondWith("ok");
			const provider = new AnthropicLLM("test-key");

			await expect(
				provider.generate({
					prompt: "describe",
					model: MODEL_ID,
					referenceImages: ["ftp://nope/img.png"],
				}),
			).rejects.toThrow(/must be an http\(s\) URL or a base64 data URI/);
			expect(calls).toHaveLength(0);
		});

		it("rejects data URIs with unsupported media types", async () => {
			respondWith("ok");
			const provider = new AnthropicLLM("test-key");

			await expect(
				provider.generate({
					prompt: "describe",
					model: MODEL_ID,
					referenceImages: ["data:image/svg+xml;base64,PHN2Zy8+"],
				}),
			).rejects.toThrow(/media type "image\/svg\+xml" is not supported/);
			expect(calls).toHaveLength(0);
		});
	});

	describe("cost", () => {
		it("prices a generation from the model's token rates", async () => {
			respondWith("Hello world");

			const { costUsd } = await new AnthropicLLM("test-key").generate({
				prompt: "hi",
				model: MODEL_ID,
			});

			expect(costUsd).toBeCloseTo((10 * 5 + 5 * 25) / 1_000_000);
		});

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

		it("fails loudly for a model it has no price for", async () => {
			respondWith("ok");

			await expect(
				new AnthropicLLM("test-key").generate({
					prompt: "hi",
					model: "custom",
				}),
			).rejects.toThrow('No price for Anthropic model "custom"');
		});
	});
});

describe("agentModel", () => {
	it("caches the prompt's last block and hands Sloppy the mark for its prefix", () => {
		const agent = new AnthropicLLM("test-key").agentModel(MODEL_ID);

		expect(agent.providerOptions.anthropic).toMatchObject({
			cacheControl: { type: "ephemeral" },
			thinking: { type: "adaptive", display: "summarized" },
		});
		expect(agent.cachedPrefix).toEqual({
			anthropic: { cacheControl: { type: "ephemeral" } },
		});
	});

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
