import { beforeEach, describe, expect, it, vi } from "vitest";
import { TOGGLE_OFF, TOGGLE_ON } from "@/lib/canvas/types";
import { FalMusic } from "../music/fal";
import { spyBundleStore } from "./_bundle-store";
import { wav } from "./_wav";

type Call = { url: string; body?: Record<string, unknown> };

const AUDIO_URL = "https://v3b.fal.media/files/b/abc/song.wav";

let calls: Call[] = [];
let status: unknown;
let output: unknown;
let durationSec: number;

const answer = (url: string): Response => {
	if (url === AUDIO_URL)
		return new Response(wav(durationSec), {
			headers: { "Content-Type": "audio/wav" },
		});
	if (url.includes("/status")) return Response.json(status);
	if (url.endsWith("/requests/req-1")) return Response.json(output);
	return Response.json({ request_id: "req-1", status: "IN_QUEUE" });
};

beforeEach(() => {
	calls = [];
	durationSec = 90;
	status = { status: "COMPLETED" };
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

const SONG =
	"Bright acoustic pop, 2:00, warm female vocals.\nLyrics:\nMorning light\nSoftly the world begins";

const generate = (model: string, params: Record<string, unknown> = {}) =>
	new FalMusic("fal-key").generate({
		prompt: "Calm lofi beat, 1:30, no lyrics.",
		model,
		...params,
	});

const request = () => calls[0];

describe("FalMusic", () => {
	const { upload } = spyBundleStore();

	it("stores the track fal returns, measured, under its own extension", async () => {
		const result = await generate("google/lyria-3.5");

		expect(calls.map(({ url }) => url)).toEqual([
			"https://queue.fal.run/google/lyria-3.5",
			"https://queue.fal.run/google/lyria-3.5/requests/req-1/status?logs=0",
			"https://queue.fal.run/google/lyria-3.5/requests/req-1",
			AUDIO_URL,
		]);
		const init = vi.mocked(fetch).mock.calls[0]?.[1];
		expect(new Headers(init?.headers).get("authorization")).toBe("Key fal-key");
		expect(result.output.result.audio).toBe("output.wav");
		expect(result.output.metadata).toEqual({ durationSec: 90 });
		expect(upload.mock.calls[0]?.[0]).toBe("music");
		expect(upload.mock.calls[0]?.[1]).toBe("fal");
		expect(upload.mock.calls[0]?.[2][0]?.contentType).toBe("audio/wav");
	});

	it("fails loudly on a model fal does not serve", async () => {
		await expect(generate("fal/unknown")).rejects.toThrow(
			'fal.ai has no music model "fal/unknown"',
		);
	});

	it("fails a song fal completed with an error, with fal's reason", async () => {
		status = { status: "COMPLETED", error: "content flagged" };

		await expect(generate("google/lyria-3.5")).rejects.toThrow(
			"fal.ai: content flagged",
		);
	});

	it("fails loudly when fal answers without audio", async () => {
		output = { detail: "ok" };

		await expect(generate("google/lyria-3.5")).rejects.toThrow();
	});

	describe("Eleven Music v2.5", () => {
		it.each([
			["unset", undefined, true],
			["off", TOGGLE_OFF, true],
			["on", TOGGLE_ON, false],
		])(
			"forces an instrumental with lyrics %s",
			async (_label, lyrics, force) => {
				await generate("elevenlabs/music/v2.5", { lyrics });

				expect(request()?.body).toMatchObject({
					force_instrumental: force,
				});
			},
		);

		it("asks for the length in milliseconds and bills each started minute", async () => {
			const { costUsd } = await generate("elevenlabs/music/v2.5", {
				durationSeconds: 90,
			});

			expect(request()).toEqual({
				url: "https://queue.fal.run/elevenlabs/music/v2.5",
				body: {
					prompt: "Calm lofi beat, 1:30, no lyrics.",
					music_length_ms: 90_000,
					force_instrumental: true,
					output_format: "mp3_44100_128",
				},
			});
			expect(costUsd).toBeCloseTo(1.2);
		});
	});

	it("doesn't bill Eleven Music's MP3 padding as another minute", async () => {
		durationSec = 60;
		const exact = await generate("elevenlabs/music/v2.5");
		durationSec = 60.05;
		const padded = await generate("elevenlabs/music/v2.5");

		expect(padded.costUsd).toBe(exact.costUsd);
	});

	describe("Lyria 3.5", () => {
		it("asks for no vocals on an instrumental", async () => {
			await generate("google/lyria-3.5");

			expect(request()?.body).toEqual({
				prompt: "Calm lofi beat, 1:30, no lyrics.\n\nInstrumental, no vocals.",
			});
		});

		it("sings the lyrics in the prompt as written, at a flat price", async () => {
			const { costUsd } = await generate("google/lyria-3.5", {
				prompt: SONG,
				lyrics: TOGGLE_ON,
			});

			expect(request()?.body).toEqual({ prompt: SONG });
			expect(costUsd).toBe(0.1);
		});
	});

	describe("MiniMax Music 3", () => {
		it("sends the lyrics apart from the style, billed by the second", async () => {
			const { costUsd } = await generate("minimax/music-3", {
				prompt: SONG,
				lyrics: TOGGLE_ON,
				durationSeconds: 120,
			});

			expect(request()).toEqual({
				url: "https://queue.fal.run/minimax/music-3",
				body: {
					prompt: "Bright acoustic pop, 2:00, warm female vocals.",
					lyrics: "Morning light\nSoftly the world begins",
					duration: 120,
				},
			});
			expect(costUsd).toBeCloseTo(0.18);
		});

		it("plays an instrumental, letting it run to the longest fal allows", async () => {
			await generate("minimax/music-3");

			expect(request()?.body).toEqual({
				prompt: "Calm lofi beat, 1:30, no lyrics.",
				lyrics: "[instrumental]",
				duration: 300,
			});
		});

		it("refuses a song with no lyrics written, before calling fal", async () => {
			await expect(
				generate("minimax/music-3", {
					prompt: "A ballad about the sea",
					lyrics: TOGGLE_ON,
				}),
			).rejects.toThrow("MiniMax Music 3 sings only written lyrics");
			expect(calls).toEqual([]);
		});
	});

	describe("Mureka 9.5", () => {
		it("makes an instrumental on its instrumental endpoint", async () => {
			const { costUsd } = await generate("mureka/v9.5");

			expect(request()).toEqual({
				url: "https://queue.fal.run/mureka/v9.5/generate/instrumental",
				body: { prompt: "Calm lofi beat, 1:30, no lyrics." },
			});
			expect(costUsd).toBe(0.15);
		});

		it("sings written lyrics to the style before them", async () => {
			const { costUsd } = await generate("mureka/v9.5", {
				prompt: SONG,
				lyrics: TOGGLE_ON,
			});

			expect(request()).toEqual({
				url: "https://queue.fal.run/mureka/v9.5/generate/song",
				body: {
					prompt: "Bright acoustic pop, 2:00, warm female vocals.",
					lyrics: "Morning light\nSoftly the world begins",
				},
			});
			expect(costUsd).toBe(0.15);
		});

		it("sings a later Lyrics: line as written", async () => {
			await generate("mureka/v9.5", {
				prompt: "Spoken word.\nLyrics:\nShe wrote\nLYRICS:\non the page",
				lyrics: TOGGLE_ON,
			});

			expect(request()?.body).toEqual({
				prompt: "Spoken word.",
				lyrics: "She wrote\nLYRICS:\non the page",
			});
		});

		it("writes its own song from a description, at fal's higher price", async () => {
			const { costUsd } = await generate("mureka/v9.5", {
				prompt: "A ballad about the sea",
				lyrics: TOGGLE_ON,
			});

			expect(request()?.body).toEqual({ prompt: "A ballad about the sea" });
			expect(costUsd).toBe(0.5);
		});
	});
});
