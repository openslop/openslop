import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateText, tool, type ModelMessage } from "ai";
import { z } from "zod";
import { BLOB_BASE_URL } from "@/lib/blob";

vi.mock("../resized-image", () => ({
	resizedImage: async (_provider: string, url: URL) =>
		new URL(`${url.href}.small.webp`),
}));

import { GoogleLLM } from "../llm/google";
import { rejected } from "../validate";

const MODEL_ID = "gemini-4-neon";
const IMAGE_BYTES = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
const ELSEWHERE = "https://elsewhere.test";

type Sent = {
	url: string;
	headers: Headers;
	body: Record<string, unknown>;
};
let sent: Sent[] = [];
let fetched: string[] = [];

const RESPONSE = {
	candidates: [
		{
			content: {
				role: "model",
				parts: [
					{
						functionCall: { name: "set_title", args: { title: "Rain Cat" } },
						thoughtSignature: "c2ln",
					},
				],
			},
			finishReason: "STOP",
		},
	],
	usageMetadata: {
		promptTokenCount: 1_000,
		cachedContentTokenCount: 400,
		candidatesTokenCount: 150,
		thoughtsTokenCount: 50,
		totalTokenCount: 1_200,
	},
};

beforeEach(() => {
	sent = [];
	fetched = [];
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			const href = String(url);
			if (href.startsWith(BLOB_BASE_URL) || href.startsWith(ELSEWHERE)) {
				fetched.push(href);
				return new Response(IMAGE_BYTES, {
					headers: { "content-type": "image/webp" },
				});
			}
			sent.push({
				url: href,
				headers: new Headers(init?.headers),
				body: JSON.parse(String(init?.body)),
			});
			return Response.json(RESPONSE);
		}),
	);
});

const looked = (url: string): ModelMessage[] => [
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
							data: { type: "url", url: new URL(url) },
						},
					],
				},
			},
		],
	},
];

async function turn(messages: ModelMessage[] = []) {
	const agent = new GoogleLLM("gm-test").agentModel(MODEL_ID);
	const result = await generateText({
		model: agent.model,
		messages: [{ role: "user", content: "name it" }, ...messages],
		tools: {
			set_title: tool({ inputSchema: z.object({ title: z.string() }) }),
		},
		reasoning: "xhigh",
		providerOptions: agent.providerOptions,
	});
	return { agent, result, request: sent[0] };
}

describe("GoogleLLM", () => {
	it("asks the Gemini API for the model at the picked thinking level", async () => {
		const { request } = await turn();

		expect(request?.url).toBe(
			`https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:generateContent`,
		);
		expect(request?.headers.get("x-goog-api-key")).toBe("gm-test");
		expect(request?.body).toMatchObject({
			generationConfig: { thinkingConfig: { thinkingLevel: "xhigh" } },
			tools: [
				{
					functionDeclarations: [
						expect.objectContaining({ name: "set_title" }),
					],
				},
			],
		});
	});

	it("reads the tool call back", async () => {
		const { result } = await turn();

		expect(result.toolCalls).toEqual([
			expect.objectContaining({
				toolName: "set_title",
				input: { title: "Rain Cat" },
			}),
		]);
	});

	it("prices a turn from the usage it reports, thinking as output and cached input at its own rate", async () => {
		const { agent, result } = await turn();

		expect(agent.costOf(result.usage)).toBeCloseTo(
			(600 * 3 + 400 * 0.15 + 200 * 15) / 1_000_000,
			8,
		);
	});

	it.each(["png", "svg"])(
		"sends a %s image of ours small and inline, since the API follows no link in a tool result",
		async (extension) => {
			const source = `${BLOB_BASE_URL}/assets/frames/frame.${extension}`;
			const { request } = await turn(looked(source));

			expect(fetched).toEqual([`${source}.small.webp`]);
			expect(JSON.stringify(request?.body.contents)).toContain(
				JSON.stringify({
					inlineData: {
						mimeType: "image/webp",
						data: Buffer.from(IMAGE_BYTES).toString("base64"),
					},
				}),
			);
		},
	);

	it("leaves an image from elsewhere to the SDK, which fetches it as it is", async () => {
		const source = `${ELSEWHERE}/frame.png`;
		const { request } = await turn(looked(source));

		expect(fetched).toEqual([source]);
		expect(JSON.stringify(request?.body.contents)).toContain('"inlineData"');
	});

	it("fails loudly for a model it has no price for", () => {
		const { costOf } = new GoogleLLM("gm-test").agentModel("gemini-next");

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
		).toThrow('No price for Google Gemini model "gemini-next"');
	});
});

const keyError = (reason: string) => ({
	error: { code: 400, status: "INVALID_ARGUMENT", details: [{ reason }] },
});

describe("GoogleLLM.validate", () => {
	it.each([
		["a model list", 200, {}, { ok: true }],
		["a bad key", 400, keyError("API_KEY_INVALID"), rejected],
		["no access", 403, {}, rejected],
	])("reads %s as the key's status", async (_case, status, body, result) => {
		const fetch = vi.fn(async () => Response.json(body, { status }));
		vi.stubGlobal("fetch", fetch);

		await expect(new GoogleLLM("gm-test").validate()).resolves.toEqual(result);
		expect(fetch).toHaveBeenCalledWith(
			"https://generativelanguage.googleapis.com/v1beta/models?pageSize=1",
			expect.objectContaining({ headers: { "x-goog-api-key": "gm-test" } }),
		);
	});

	it("gives no answer for a 400 that is not about the key", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () =>
				Response.json(keyError("RATE_LIMIT_EXCEEDED"), { status: 400 }),
			),
		);

		await expect(new GoogleLLM("gm-test").validate()).rejects.toThrow(
			"The provider answered 400.",
		);
	});
});
