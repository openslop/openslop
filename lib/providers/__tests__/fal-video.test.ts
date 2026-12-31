import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../audio-cut", async (importOriginal) => ({
	...(await importOriginal<typeof import("../audio-cut")>()),
	cutVoice: async (voice: { url: string; durationSec: number }) => voice,
}));

import { rejected } from "../validate";
import { FalVideo } from "../video/fal";
import { spyBundleStore } from "./_bundle-store";

type Call = { method: string; url: string; body?: Record<string, unknown> };

let calls: Call[] = [];
let answer: (call: Call) => Response;

const queued = () => Response.json({ request_id: "req-1", status: "IN_QUEUE" });

beforeEach(() => {
	calls = [];
	answer = queued;
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			const call = {
				method: (init?.method ?? "GET").toUpperCase(),
				url: String(url),
				body: init?.body ? JSON.parse(String(init.body)) : undefined,
			};
			calls.push(call);
			return answer(call);
		}),
	);
});

const avatar = (name: string) => `https://img/${name}.png`;
const voice = (name: string, durationSec = 6) => ({
	url: `https://audio/${name}.mp3`,
	durationSec,
});
const SOL = { name: "Sol", avatarUrl: avatar("Sol"), voice: voice("sol") };
const MIRA = { name: "Mira", avatarUrl: avatar("Mira") };

const submitted = () => calls.at(-1);

const submit = (params: Record<string, unknown>) =>
	new FalVideo("fal-key").submit({
		prompt: "{{Sol}} waves at {{Mira}}",
		model: "kling/v4",
		duration: 5,
		resolution: "720p",
		width: 1280,
		height: 720,
		...params,
	});

describe("FalVideo", () => {
	describe("Kling 4", () => {
		it("queues text-to-video with the key when nothing conditions the shot", async () => {
			await expect(submit({ prompt: "a sunset" })).resolves.toBe("req-1");

			expect(submitted()).toMatchObject({
				method: "POST",
				url: "https://queue.fal.run/kling/v4/text-to-video",
				body: {
					prompt: "a sunset",
					duration: 5,
					resolution: "720p",
					aspect_ratio: "16:9",
				},
			});
			const init = vi.mocked(fetch).mock.calls[0]?.[1];
			expect(new Headers(init?.headers).get("authorization")).toBe(
				"Key fal-key",
			);
		});

		it("opens on a start frame through reference-to-video, its aspect from the frame", async () => {
			await submit({ prompt: "it moves", frameImage: "https://img/frame.png" });

			expect(submitted()).toMatchObject({
				url: "https://queue.fal.run/kling/v4/reference-to-video",
				body: {
					start_image_url: "https://img/frame.png",
					aspect_ratio: "auto",
					image_urls: [],
					elements: [],
				},
			});
		});

		it("shows Kling the reference images of a shot with no characters", async () => {
			await submit({
				prompt: "a sunset",
				referenceImages: ["https://img/ref.png"],
			});

			expect(submitted()).toMatchObject({
				url: "https://queue.fal.run/kling/v4/reference-to-video",
				body: { image_urls: ["https://img/ref.png"], aspect_ratio: "16:9" },
			});
		});

		it("casts characters as @Element elements, each voice cloned and bound to its own", async () => {
			answer = ({ url }) =>
				url.endsWith("/create-voice")
					? Response.json({ voice_id: "voice-sol" })
					: queued();

			await submit({
				characterAssets: [SOL, MIRA],
				referenceImages: ["https://img/ref.png"],
			});

			expect(calls[0]).toMatchObject({
				url: "https://fal.run/fal-ai/kling-video/create-voice",
				body: { voice_url: SOL.voice.url },
			});
			expect(submitted()?.body).toEqual({
				prompt: "@Element1 waves at @Element2",
				duration: 5,
				resolution: "720p",
				aspect_ratio: "16:9",
				image_urls: ["https://img/ref.png"],
				elements: [
					{
						frontal_image_url: avatar("Sol"),
						reference_image_urls: [avatar("Sol")],
						voice_id: "voice-sol",
					},
					{
						frontal_image_url: avatar("Mira"),
						reference_image_urls: [avatar("Mira")],
					},
				],
			});
		});

		it("binds at most three voices, and none too short for Kling to learn", async () => {
			answer = ({ url }) =>
				url.endsWith("/create-voice")
					? Response.json({ voice_id: "voice" })
					: queued();
			const cast = ["A", "B", "C", "D"].map((name) => ({
				name,
				avatarUrl: avatar(name),
				voice: voice(name),
			}));

			await submit({
				characterAssets: [{ ...SOL, voice: voice("sol", 2) }, ...cast],
			});

			const elements = submitted()?.body?.elements as { voice_id?: string }[];
			expect(elements.map(({ voice_id }) => voice_id)).toEqual([
				undefined,
				"voice",
				"voice",
				"voice",
				undefined,
			]);
		});
	});

	describe("Kling 4.5 Preview", () => {
		const kling45 = (params: Record<string, unknown>) =>
			submit({
				model: "kling/v4.5-preview",
				resolution: "1080p",
				width: 1920,
				height: 1080,
				...params,
			});

		it("names its cast and references as @Image, sending no voices", async () => {
			await kling45({
				characterAssets: [SOL, MIRA],
				referenceImages: ["https://img/ref.png"],
			});

			expect(calls).toHaveLength(1);
			expect(submitted()?.url).toBe(
				"https://queue.fal.run/kling/v4.5-preview/reference-to-video",
			);
			expect(submitted()?.body).toEqual({
				prompt: "@Image1 waves at @Image2",
				duration: 5,
				resolution: "1080p",
				aspect_ratio: "16:9",
				image_urls: [avatar("Sol"), avatar("Mira"), "https://img/ref.png"],
			});
		});

		it("pins a start frame that is the shot's only picture", async () => {
			await kling45({ frameImage: "https://img/frame.png" });

			expect(submitted()?.url).toBe(
				"https://queue.fal.run/kling/v4.5-preview/image-to-video",
			);
			expect(submitted()?.body).toEqual({
				prompt: "Sol waves at Mira",
				duration: 5,
				resolution: "1080p",
				start_image_url: "https://img/frame.png",
			});
		});

		it("keeps the start frame among its nine pictures beside a cast", async () => {
			const references = Array.from(
				{ length: 10 },
				(_, i) => `https://img/ref-${i}.png`,
			);

			await kling45({
				characterAssets: [SOL],
				referenceImages: references,
				frameImage: "https://img/frame.png",
			});

			expect(submitted()?.body).toMatchObject({
				prompt: "@Image9 as the first frame. @Image1 waves at Mira",
				image_urls: [
					avatar("Sol"),
					...references.slice(0, 7),
					"https://img/frame.png",
				],
			});
		});
	});

	describe("Seedance 2.6", () => {
		const seedance = (params: Record<string, unknown>) =>
			submit({ model: "bytedance/seedance-2.6", ...params });

		it("queues text-to-video with its duration as fal's string", async () => {
			await seedance({ prompt: "a sunset" });

			expect(submitted()).toMatchObject({
				url: "https://queue.fal.run/bytedance/seedance-2.6/text-to-video",
				body: {
					prompt: "a sunset",
					duration: "5",
					resolution: "720p",
					aspect_ratio: "16:9",
				},
			});
		});

		it("names its cast @Image and voices @Audio, the start frame last and cued", async () => {
			await seedance({
				characterAssets: [SOL, MIRA],
				frameImage: "https://img/frame.png",
			});

			expect(submitted()).toMatchObject({
				url: "https://queue.fal.run/bytedance/seedance-2.6/reference-to-video",
				body: {
					prompt:
						"@Image3 as the first frame. @Audio1 defines @Image1's vocal timbre, pitch, and speech cadence. @Image1 waves at @Image2",
					image_urls: [avatar("Sol"), avatar("Mira"), "https://img/frame.png"],
					audio_urls: [SOL.voice.url],
				},
			});
		});
	});

	it.each([
		"kling/v4",
		"kling/v4.5-preview",
		"bytedance/seedance-2.6",
		"bytedance/seedance-2.6/flash",
	])(
		"asks %s for portrait when the shot is taller than wide",
		async (model) => {
			await submit({
				prompt: "a sunset",
				model,
				resolution: "1080p",
				width: 1080,
				height: 1920,
			});

			expect(submitted()?.url).toBe(
				`https://queue.fal.run/${model}/text-to-video`,
			);

			expect(submitted()?.body?.aspect_ratio).toBe("9:16");
		},
	);

	it("names fal's own complaint when it refuses the request", async () => {
		answer = () =>
			Response.json(
				{
					detail: [{ msg: "duration too long" }, { msg: "prompt flagged" }],
				},
				{ status: 422 },
			);

		await expect(submit({ prompt: "a sunset" })).rejects.toThrow(
			"fal.ai: duration too long, prompt flagged",
		);
	});

	describe("poll", () => {
		const { upload } = spyBundleStore();

		const poll = (status: Record<string, unknown>) => {
			answer = ({ url }) =>
				new URL(url).pathname.endsWith("/status")
					? Response.json({ request_id: "req-1", ...status })
					: Response.json({ video: { url: "https://fal.media/out.mp4" } });
			return new FalVideo("fal-key").poll("req-1", {
				prompt: "a sunset",
				model: "bytedance/seedance-2.6",
				duration: 10,
				resolution: "1080p",
			});
		};

		it("is pending while fal works, asking the model's app", async () => {
			await expect(poll({ status: "IN_PROGRESS" })).resolves.toEqual({
				kind: "pending",
			});
			expect(calls[0]?.url).toBe(
				"https://queue.fal.run/bytedance/seedance-2.6/requests/req-1/status?logs=0",
			);
			expect(upload).not.toHaveBeenCalled();
		});

		it("fails a request fal completed with an error, with fal's reason", async () => {
			await expect(
				poll({ status: "COMPLETED", error: "content flagged" }),
			).rejects.toThrow("fal.ai: content flagged");
		});

		it("rejects a completed request whose error isn't text", async () => {
			await expect(
				poll({ status: "COMPLETED", error: { msg: "content flagged" } }),
			).rejects.toThrow("expected string");
			expect(upload).not.toHaveBeenCalled();
		});

		it("stores the video and prices it per second at its resolution", async () => {
			const result = await poll({ status: "COMPLETED" });

			expect(calls[1]?.url).toBe(
				"https://queue.fal.run/bytedance/seedance-2.6/requests/req-1",
			);
			expect(upload).toHaveBeenCalledWith(
				"video",
				"fal",
				[expect.objectContaining({ url: "https://fal.media/out.mp4" })],
				{ jobId: "req-1", durationSec: 10 },
			);
			expect(result.kind === "ready" && result.costUsd).toBeCloseTo(12.44);
		});
	});

	it.each([
		[200, { ok: true }],
		[401, rejected],
	])("reads a %i from fal as the key's status", async (status, result) => {
		answer = () => new Response("{}", { status });

		await expect(new FalVideo("fal-key").validate()).resolves.toEqual(result);
		const init = vi.mocked(fetch).mock.calls[0]?.[1];
		expect(new Headers(init?.headers).get("authorization")).toBe("Key fal-key");
	});
});
