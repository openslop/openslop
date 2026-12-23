import { beforeEach, describe, expect, it, vi } from "vitest";
import { FalSFX } from "../sfx/fal";
import { spyBundleStore } from "./_bundle-store";
import { wav } from "./_wav";

type Call = { url: string; body?: Record<string, unknown> };

const AUDIO_URL = "https://v3b.fal.media/files/b/abc/door.mp3";

let calls: Call[] = [];
let output: unknown;

const answer = (url: string): Response => {
	if (url === AUDIO_URL)
		return new Response(wav(5), { headers: { "Content-Type": "audio/mpeg" } });
	if (url.includes("/status")) return Response.json({ status: "COMPLETED" });
	if (url.endsWith("/requests/req-1")) return Response.json(output);
	return Response.json({ request_id: "req-1", status: "IN_QUEUE" });
};

beforeEach(() => {
	calls = [];
	output = { audio: { url: AUDIO_URL } };
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			const call = {
				url: String(url),
				body: init?.body ? JSON.parse(String(init.body)) : undefined,
			};
			calls.push(call);
			return answer(call.url);
		}),
	);
});

const generate = (model: string, params: Record<string, unknown> = {}) =>
	new FalSFX("fal-key").generate({
		prompt: "a heavy wooden door creaks shut",
		model,
		...params,
	});

describe("FalSFX", () => {
	const { upload } = spyBundleStore();

	it("stores the sound fal returns, measured, under its own extension", async () => {
		const result = await generate("fal-ai/mmaudio-v2/text-to-audio");

		expect(calls.map(({ url }) => url)).toEqual([
			"https://queue.fal.run/fal-ai/mmaudio-v2/text-to-audio",
			"https://queue.fal.run/fal-ai/mmaudio-v2/requests/req-1/status?logs=0",
			"https://queue.fal.run/fal-ai/mmaudio-v2/requests/req-1",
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

		expect(calls[0]).toEqual({ url: `https://queue.fal.run/${model}`, body });
	});

	it("leaves the length to the model when none is asked for", async () => {
		await generate("elevenlabs/sound-effects/v3");

		expect(calls[0]?.body).not.toHaveProperty("duration_seconds");
	});

	it("keeps Mirelo's one sample from the list it returns", async () => {
		output = { audio: [{ url: AUDIO_URL }] };

		const result = await generate("mirelo-ai/sfx2.0/text-to-audio");

		expect(calls.at(-1)?.url).toBe(AUDIO_URL);
		expect(result.output.result.audio).toBe("output.mp3");
	});

	it("prices the sound by its measured length", async () => {
		const { costUsd } = await generate("fal-ai/mmaudio-v2/text-to-audio");

		expect(costUsd).toBeCloseTo(0.005, 8);
	});
});
