import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateText, tool, type ModelMessage } from "ai";
import { z } from "zod";

vi.mock("../resized-image", () => ({
	resizedImage: async (_provider: string, url: URL) =>
		new URL(url.href.replace("cdn.test", "small.test")),
}));

import { OpenAILLM } from "../llm/openai";

const MODEL_ID = "gpt-6.2-sol";

type Sent = { url: string; body: Record<string, unknown> };
let sent: Sent[] = [];

const RESPONSE = {
	id: "resp_1",
	object: "response",
	created_at: 1_800_000_000,
	model: MODEL_ID,
	status: "completed",
	incomplete_details: null,
	output: [
		{
			type: "function_call",
			id: "fc_1",
			call_id: "call_1",
			name: "set_title",
			arguments: '{"title":"Rain Cat"}',
			status: "completed",
		},
	],
	usage: {
		input_tokens: 1_000,
		input_tokens_details: { cached_tokens: 400 },
		output_tokens: 200,
		output_tokens_details: { reasoning_tokens: 50 },
		total_tokens: 1_200,
	},
};

beforeEach(() => {
	sent = [];
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			sent.push({ url: String(url), body: JSON.parse(String(init?.body)) });
			return Response.json(RESPONSE);
		}),
	);
});

const looked = (extension: string): ModelMessage[] => [
	{
		role: "assistant",
		content: [
			{
				type: "tool-call",
				toolCallId: "v1",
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
				toolCallId: "v1",
				toolName: "view_result",
				output: {
					type: "content",
					value: [
						{
							type: "file",
							mediaType: "image",
							data: {
								type: "url",
								url: new URL(`https://cdn.test/frame.${extension}`),
							},
						},
					],
				},
			},
		],
	},
];

async function turn(messages: ModelMessage[] = []) {
	const agent = new OpenAILLM("sk-test").agentModel(MODEL_ID);
	const result = await generateText({
		model: agent.model,
		messages: [{ role: "user", content: "name it" }, ...messages],
		tools: {
			set_title: tool({ inputSchema: z.object({ title: z.string() }) }),
		},
		reasoning: "high",
		providerOptions: agent.providerOptions,
	});
	return { agent, result, request: sent[0] };
}

describe("OpenAILLM", () => {
	it("asks the Responses API for the model at the picked effort, keeping nothing server side", async () => {
		const { request } = await turn();

		expect(request?.url).toBe("https://api.openai.com/v1/responses");
		expect(request?.body).toMatchObject({
			model: MODEL_ID,
			reasoning: { effort: "high" },
			store: false,
			include: ["reasoning.encrypted_content"],
		});
		expect(request?.body.tools).toEqual([
			expect.objectContaining({ type: "function", name: "set_title" }),
		]);
	});

	it("reads back the tool call", async () => {
		const { result } = await turn();

		expect(result.toolCalls).toEqual([
			expect.objectContaining({
				toolCallId: "call_1",
				toolName: "set_title",
				input: { title: "Rain Cat" },
			}),
		]);
	});

	it("prices a turn from the usage it reports, cached input at its own rate", async () => {
		const { agent, result } = await turn();

		expect(agent.costOf(result.usage)).toBeCloseTo(
			(600 * 2 + 400 * 0.1 + 200 * 10) / 1_000_000,
			8,
		);
	});

	it.each(["svg", "gif"])(
		"sends a %s image as a raster copy, since the API reads none",
		async (extension) => {
			const { request } = await turn(looked(extension));

			expect(JSON.stringify(request?.body.input)).toContain(
				`https://small.test/frame.${extension}`,
			);
		},
	);

	it("sends a PNG image as it is", async () => {
		const { request } = await turn(looked("png"));

		expect(JSON.stringify(request?.body.input)).toContain(
			"https://cdn.test/frame.png",
		);
	});

	it("fails loudly for a model it has no price for", () => {
		const { costOf } = new OpenAILLM("sk-test").agentModel("gpt-next");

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
		).toThrow('No price for OpenAI model "gpt-next"');
	});

	it.each([
		[200, { ok: true }],
		[401, { ok: false, error: "The provider rejected this key." }],
	])(
		"reads a %i from the models list as the key's status",
		async (status, result) => {
			const fetch = vi.fn(async () => new Response("{}", { status }));
			vi.stubGlobal("fetch", fetch);

			await expect(new OpenAILLM("sk-test").validate()).resolves.toEqual(
				result,
			);
			expect(fetch).toHaveBeenCalledWith(
				"https://api.openai.com/v1/models",
				expect.objectContaining({
					headers: { Authorization: "Bearer sk-test" },
				}),
			);
		},
	);
});
