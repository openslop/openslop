import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../resized-image", () => ({
	resizedImage: async (_provider: string, url: URL) =>
		new URL(`${url.href}.webp`),
}));

import { OpenAIImage, PRICE } from "../image/openai";
import { rejected } from "../validate";
import { spyBundleStore } from "./_bundle-store";

const SUNBURST = "gpt-image-2.6-sunburst";

const USAGE = {
	input_tokens: 1_050,
	input_tokens_details: { text_tokens: 50, image_tokens: 1_000 },
	output_tokens: 2_000,
	total_tokens: 3_050,
};

type Sent = { url: string; headers: Headers; body: Record<string, unknown> };
let sent: Sent[] = [];

function answer(status: number, body: unknown) {
	sent = [];
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: string, init: RequestInit) => {
			sent.push({
				url,
				headers: new Headers(init.headers),
				body: JSON.parse(String(init.body)),
			});
			return new Response(JSON.stringify(body), { status });
		}),
	);
}

const answerImage = (b64_json = "aGVsbG8=") =>
	answer(200, { data: [{ b64_json }], usage: USAGE });

const generate = (params: Partial<Parameters<OpenAIImage["generate"]>[0]>) =>
	new OpenAIImage("test-key").generate({
		prompt: "a cat",
		model: SUNBURST,
		...params,
	});

describe("OpenAIImage", () => {
	const { upload } = spyBundleStore();

	beforeEach(() => answerImage());

	it("generates from text at the model's default size, as a JPEG", async () => {
		await generate({});

		expect(sent).toEqual([
			{
				url: "https://api.openai.com/v1/images/generations",
				headers: expect.any(Headers),
				body: {
					model: SUNBURST,
					prompt: "a cat",
					size: "2048x1152",
					output_format: "jpeg",
					n: 1,
				},
			},
		]);
		expect(sent[0]?.headers.get("authorization")).toBe("Bearer test-key");
	});

	it("renders at the resolution and size it was asked for", async () => {
		await generate({ resolution: "1440p", width: 1440, height: 2560 });

		expect(sent[0]?.body).toMatchObject({ size: "1440x2560" });
	});

	it("sends reference images to the edits endpoint, avatars first, each named by its position", async () => {
		await generate({
			prompt: "{{Red}} hands {{Wolf}} a cup and {{Granny}} smiles",
			characterAssets: [
				{ name: "Red", avatarUrl: "https://img/red.png" },
				{ name: "Granny", voice: { url: "https://a/g.mp3", durationSec: 3 } },
				{ name: "Wolf", avatarUrl: "https://img/wolf.png" },
			],
			referenceImages: ["https://img/style.png"],
		});

		expect(sent[0]?.url).toBe("https://api.openai.com/v1/images/edits");
		expect(sent[0]?.body).toMatchObject({
			prompt: "Image 1 hands Image 2 a cup and Granny smiles",
			images: [
				{ image_url: "https://img/red.png" },
				{ image_url: "https://img/wolf.png" },
				{ image_url: "https://img/style.png" },
			],
		});
	});

	it("sends a WebP copy of an avatar or reference OpenAI can't read", async () => {
		await generate({
			characterAssets: [{ name: "Red", avatarUrl: "https://img/red.svg" }],
			referenceImages: [
				"https://img/style.gif",
				"https://img/style.avif",
				"https://img/style.png",
			],
		});

		expect(sent[0]?.body.images).toEqual([
			{ image_url: "https://img/red.svg.webp" },
			{ image_url: "https://img/style.gif.webp" },
			{ image_url: "https://img/style.avif.webp" },
			{ image_url: "https://img/style.png" },
		]);
	});

	it("sends at most the 16 images an edit takes", async () => {
		await generate({
			referenceImages: Array.from(
				{ length: 20 },
				(_, i) => `https://img/${i}.png`,
			),
		});

		expect(sent[0]?.body.images).toHaveLength(16);
	});

	it("stores the decoded picture under the format it asked for", async () => {
		await generate({ format: "webp" });

		expect(sent[0]?.body).toMatchObject({ output_format: "webp" });
		expect(upload).toHaveBeenCalledWith(
			"image",
			"openai",
			[
				{
					key: "image",
					filename: "output.webp",
					data: Buffer.from("hello"),
					contentType: "image/webp",
				},
			],
			undefined,
		);
	});

	it("prices the generation from the tokens OpenAI reports", async () => {
		const { costUsd } = await generate({});

		const { text_tokens, image_tokens } = USAGE.input_tokens_details;
		expect(costUsd).toBeCloseTo(
			(text_tokens * PRICE.textInput +
				image_tokens * PRICE.imageInput +
				USAGE.output_tokens * PRICE.imageOutput) /
				1_000_000,
			10,
		);
	});

	it("passes on OpenAI's own reason for a refusal", async () => {
		answer(400, {
			error: { message: "Your request was rejected by the safety system." },
		});

		await expect(generate({})).rejects.toThrow(
			"OpenAI: Your request was rejected by the safety system.",
		);
		expect(upload).not.toHaveBeenCalled();
	});

	it("says what status came back when the error has no message", async () => {
		answer(502, "Bad gateway");

		await expect(generate({})).rejects.toThrow("OpenAI: answered 502");
	});

	it("fails loudly when the answer holds no image", async () => {
		answer(200, { data: [], usage: USAGE });

		await expect(generate({})).rejects.toThrow();
		expect(upload).not.toHaveBeenCalled();
	});

	it("refuses a model OpenAI doesn't list", async () => {
		await expect(generate({ model: "dall-e-3" })).rejects.toThrow(
			'OpenAI has no image model "dall-e-3"',
		);
		expect(sent).toEqual([]);
	});

	it.each([
		[200, { ok: true }],
		[401, rejected],
	])("checks the key against the models list (%i)", async (status, result) => {
		const fetch = vi.fn(async () => new Response("{}", { status }));
		vi.stubGlobal("fetch", fetch);

		await expect(new OpenAIImage("test-key").validate()).resolves.toEqual(
			result,
		);
		expect(fetch).toHaveBeenCalledWith(
			"https://api.openai.com/v1/models",
			expect.objectContaining({
				headers: { Authorization: "Bearer test-key" },
			}),
		);
	});
});
