import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateText, type ModelMessage, streamText, tool } from "ai";
import { z } from "zod";

vi.mock("../resized-image", () => ({
	resizedImage: async (_provider: string, url: URL) =>
		new URL(url.href.replace("cdn.test", "small.test")),
}));

import { blobStore } from "@/lib/blob";
import { OpenRouterLLM } from "../llm/openrouter";
import { rejected } from "../validate";
import { lookAt } from "./_look-at";

const MODEL_ID = "anthropic/claude-opus-5.6";

const USAGE = {
	prompt_tokens: 1_000,
	completion_tokens: 200,
	total_tokens: 1_200,
	cost: 0.0123,
};

const TOOL_CALL = {
	id: "call_1",
	type: "function",
	function: { name: "set_title", arguments: '{"title":"Rain Cat"}' },
};

const ANSWER = {
	id: "gen-1",
	object: "chat.completion",
	created: 1_800_000_000,
	model: MODEL_ID,
	choices: [
		{
			index: 0,
			finish_reason: "tool_calls",
			message: { role: "assistant", content: null, tool_calls: [TOOL_CALL] },
		},
	],
	usage: USAGE,
};

const sse = (...chunks: object[]) =>
	new Response(
		[...chunks.map((chunk) => JSON.stringify(chunk)), "[DONE]"]
			.map((data) => `data: ${data}\n\n`)
			.join(""),
		{ headers: { "content-type": "text/event-stream" } },
	);

const chunk = (
	delta: object,
	finish_reason: string | null = null,
	usage?: object,
) => ({
	...ANSWER,
	object: "chat.completion.chunk",
	usage,
	choices: [{ index: 0, delta, finish_reason }],
});

type Sent = {
	url: string;
	headers: Headers;
	body: { messages: { role: string; content: unknown }[] } & Record<
		string,
		unknown
	>;
};
let sent: Sent[] = [];

const answerWith = (answer: () => Response) =>
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			sent.push({
				url: String(url),
				headers: new Headers(init?.headers),
				body: JSON.parse(String(init?.body)),
			});
			return answer();
		}),
	);

beforeEach(() => {
	sent = [];
	answerWith(() => Response.json(ANSWER));
});

const tools = {
	set_title: tool({ inputSchema: z.object({ title: z.string() }) }),
};

async function turn(messages: ModelMessage[] = []) {
	const agent = new OpenRouterLLM("sk-or-test").agentModel(MODEL_ID);
	const result = await generateText({
		model: agent.model,
		instructions: {
			role: "system",
			content: "You are Sloppy.",
			providerOptions: agent.cachedPrefix,
		},
		messages: [{ role: "user", content: "name it" }, ...messages],
		tools,
		reasoning: "high",
		providerOptions: agent.providerOptions,
	});
	return { agent, result, request: sent[0] };
}

describe("OpenRouterLLM", () => {
	it("asks for the model with the key, the picked effort and the tools", async () => {
		const { request } = await turn();

		expect(request?.url).toBe("https://openrouter.ai/api/v1/chat/completions");
		expect(request?.headers.get("authorization")).toBe("Bearer sk-or-test");
		expect(request?.body).toMatchObject({
			model: MODEL_ID,
			reasoning: { effort: "high" },
			tools: [{ type: "function", function: { name: "set_title" } }],
		});
	});

	it("marks the instructions and the transcript to cache", async () => {
		const { request } = await turn();

		expect(JSON.stringify(request?.body.messages[0])).toContain(
			'"cache_control":{"type":"ephemeral"}',
		);
		expect(request?.body.cache_control).toEqual({ type: "ephemeral" });
	});

	it("reads the tool call and the cost off the answer", async () => {
		const { agent, result } = await turn();

		expect(result.toolCalls).toEqual([
			expect.objectContaining({
				toolName: "set_title",
				input: { title: "Rain Cat" },
			}),
		]);
		expect(agent.costOf(result.finalStep.usage)).toBe(USAGE.cost);
	});

	it("reads the cost off a streamed turn", async () => {
		answerWith(() =>
			sse(
				chunk({ role: "assistant", content: "Rain Cat" }),
				chunk({}, "stop", USAGE),
			),
		);
		const agent = new OpenRouterLLM("sk-or-test").agentModel(MODEL_ID);
		const result = streamText({ model: agent.model, prompt: "name it" });

		await expect(result.text).resolves.toBe("Rain Cat");
		expect(agent.costOf((await result.finalStep).usage)).toBe(USAGE.cost);
	});

	it.each(["frame.png", "logo.svg"])(
		"shows the model the resized copy of %s from a tool",
		async (file) => {
			const { request } = await turn(lookAt(file));

			expect(request?.body.messages.at(-1)).toMatchObject({
				role: "tool",
				content: [
					{
						type: "image_url",
						image_url: { url: `https://small.test/${file}` },
					},
				],
			});
		},
	);

	it("sends an image in our store as bytes of its own type in local mode", async () => {
		vi.stubEnv("NEXT_PUBLIC_OPENSLOP_LOCAL", "1");
		vi.spyOn(blobStore, "holds").mockReturnValue(true);
		const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
		const answer = vi.mocked(fetch);
		vi.stubGlobal(
			"fetch",
			async (url: RequestInfo | URL, init?: RequestInit) =>
				String(url).startsWith("https://small.test/")
					? new Response(webp)
					: answer(url, init),
		);

		const { request } = await turn(lookAt("frame.png"));

		expect(JSON.stringify(request?.body.messages.at(-1))).toContain(
			`"url":"data:image/webp;base64,${Buffer.from(webp).toString("base64")}"`,
		);
	});

	it("surfaces OpenRouter's own message when it refuses a turn", async () => {
		answerWith(() =>
			Response.json(
				{ error: { message: "Insufficient credits", code: 402 } },
				{ status: 402 },
			),
		);

		await expect(turn()).rejects.toThrow("Insufficient credits");
	});

	it.each([
		[200, { ok: true }],
		[401, rejected],
	])(
		"reads a %i from the key's record as its status",
		async (status, result) => {
			const fetch = vi.fn(async () => new Response("{}", { status }));
			vi.stubGlobal("fetch", fetch);

			await expect(new OpenRouterLLM("sk-or-test").validate()).resolves.toEqual(
				result,
			);
			expect(fetch).toHaveBeenCalledWith(
				"https://openrouter.ai/api/v1/key",
				expect.objectContaining({
					headers: { Authorization: "Bearer sk-or-test" },
				}),
			);
		},
	);
});
