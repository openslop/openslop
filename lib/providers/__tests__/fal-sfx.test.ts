import { beforeEach, describe, expect, it, vi } from "vitest";

const durationSec = vi.hoisted(() => ({ value: 5 }));

vi.mock("../audio-duration", () => ({
	audioDurationSec: async () => durationSec.value,
}));

import { FalSFX } from "../sfx/fal";
import { spyBundleStore } from "./_bundle-store";

type Call = { url: string; body?: Record<string, unknown> };

const AUDIO_URL = "https://v3b.fal.media/files/b/abc/door.mp3";

let calls: Call[] = [];
let output: unknown;

beforeEach(() => {
	calls = [];
	durationSec.value = 5;
	output = { audio: { url: AUDIO_URL } };
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			const call = {
				url: String(url),
				body: init?.body ? JSON.parse(String(init.body)) : undefined,
			};
			calls.push(call);
			return call.url === AUDIO_URL
				? new Response(new Uint8Array([1, 2, 3]), {
						headers: { "Content-Type": "audio/mpeg" },
					})
				: Response.json(output);
		}),
	);
});

const generate = (model: string, params: Record<string, unknown> = {}) =>
	new FalSFX("fal-key").generate({
		prompt: "a heavy wooden door creaks shut",
		model,
		...params,
	});

const request = () => calls[0];

describe("FalSFX", () => {
	const { upload } = spyBundleStore();

	it("stores the sound fal returns, measured, under its own extension", async () => {
		const result = await generate("fal-ai/mmaudio-v2/text-to-audio");

		expect(calls.map(({ url }) => url)).toEqual([
			"https://fal.run/fal-ai/mmaudio-v2/text-to-audio",
			AUDIO_URL,
		]);
		const init = vi.mocked(fetch).mock.calls[0]?.[1];
		expect(new Headers(init?.headers).get("authorization")).toBe("Key fal-key");
		expect(result.output.result.audio).toBe("output.mp3");
		expect(result.output.metadata).toEqual({ durationSec: 5 });
		expect(upload.mock.calls[0]?.slice(0, 2)).toEqual(["sfx", "fal"]);
		expect(upload.mock.calls[0]?.[2][0]?.contentType).toBe("audio/mpeg");
	});

	it("fails loudly on a model fal does not serve", async () => {
		await expect(generate("fal/unknown")).rejects.toThrow(
			'fal.ai has no sound effects model "fal/unknown"',
		);
		expect(calls).toEqual([]);
	});

	it("fails loudly when fal answers without audio", async () => {
		output = { detail: "ok" };

		await expect(generate("fal-ai/mmaudio-v2/text-to-audio")).rejects.toThrow();
	});

	it.each([
		[
			"elevenlabs/sound-effects/v3",
			{
				text: "a heavy wooden door creaks shut",
				duration_seconds: 4,
				output_format: "mp3_44100_128",
			},
		],
		[
			"fal-ai/mmaudio-v2/text-to-audio",
			{ prompt: "a heavy wooden door creaks shut", duration: 4 },
		],
		[
			"mirelo-ai/sfx2.0/text-to-audio",
			{
				prompt: "a heavy wooden door creaks shut",
				duration: 4,
				num_samples: 1,
				upload_audio_format: "mp3",
			},
		],
		[
			"fal-ai/stable-audio-3/small/sfx/text-to-audio",
			{
				prompt: "a heavy wooden door creaks shut",
				duration: 4,
				output_format: "mp3",
			},
		],
	])("asks %s for the requested duration", async (model, body) => {
		await generate(model, { durationSeconds: 4 });

		expect(request()).toEqual({ url: `https://fal.run/${model}`, body });
	});

	it("leaves the length to the model when none is asked for", async () => {
		await generate("elevenlabs/sound-effects/v3");

		expect(request()?.body).not.toHaveProperty("duration_seconds");
	});

	it("keeps Mirelo's one sample from the list it returns", async () => {
		output = { audio: [{ url: AUDIO_URL }], seeds: [7], model: "sfx2.0" };

		const result = await generate("mirelo-ai/sfx2.0/text-to-audio");

		expect(calls.at(-1)?.url).toBe(AUDIO_URL);
		expect(result.output.result.audio).toBe("output.mp3");
	});

	it.each([
		["elevenlabs/sound-effects/v3", 0.02],
		["fal-ai/mmaudio-v2/text-to-audio", 0.01],
		["mirelo-ai/sfx2.0/text-to-audio", 0.1],
		["fal-ai/stable-audio-3/small/sfx/text-to-audio", 0.0206],
	])("prices a ten-second sound from %s", async (model, usd) => {
		durationSec.value = 10;
		output =
			model === "mirelo-ai/sfx2.0/text-to-audio"
				? { audio: [{ url: AUDIO_URL }] }
				: { audio: { url: AUDIO_URL } };

		const { costUsd } = await generate(model);

		expect(costUsd).toBeCloseTo(usd, 8);
	});
});
