import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../audio-cut", async (importOriginal) => ({
	...(await importOriginal<typeof import("../audio-cut")>()),
	cutVoice: async (voice: { url: string; durationSec: number }) => voice,
}));

import { BYTEPLUS_VIDEO_MODELS } from "@/lib/connectors/video/byteplus/models";
import { rejected } from "../validate";
import { BytePlusVideo } from "../video/byteplus";
import { spyBundleStore } from "./_bundle-store";

const TASKS =
	"https://ark.ap-southeast.bytepluses.com/api/v3/contents/generations/tasks";
const SEEDANCE = BYTEPLUS_VIDEO_MODELS["Seedance 2.5"].id;
const FLASH = BYTEPLUS_VIDEO_MODELS["Seedance 2.5 Flash"].id;

type Call = { method: string; url: string; body?: Record<string, unknown> };

let calls: Call[] = [];
let answer: (call: Call) => Response;

beforeEach(() => {
	calls = [];
	answer = () => Response.json({ id: "cgt-1" });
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
	new BytePlusVideo("ark-key").submit({
		prompt: "{{Sol}} waves at {{Mira}}",
		model: SEEDANCE,
		duration: 12,
		resolution: "1080p",
		width: 1920,
		height: 1080,
		...params,
	});

const image = (url: string) => ({
	type: "image_url",
	image_url: { url },
	role: "reference_image",
});

describe("BytePlusVideo", () => {
	it("creates a text-to-video task with the key, with sound and no watermark", async () => {
		await expect(submit({ prompt: "a sunset" })).resolves.toBe("cgt-1");

		expect(submitted()).toEqual({
			method: "POST",
			url: TASKS,
			body: {
				model: SEEDANCE,
				content: [{ type: "text", text: "a sunset" }],
				resolution: "1080p",
				ratio: "16:9",
				duration: 12,
				generate_audio: true,
				watermark: false,
			},
		});
		const init = vi.mocked(fetch).mock.calls[0]?.[1];
		expect(new Headers(init?.headers).get("authorization")).toBe(
			"Bearer ark-key",
		);
	});

	it("asks for portrait when the shot is taller than wide", async () => {
		await submit({ prompt: "a sunset", width: 1080, height: 1920 });

		expect(submitted()?.body?.ratio).toBe("9:16");
	});

	it("sends its cast and the start frame as reference images, and voices as reference audio", async () => {
		await submit({
			characterAssets: [SOL, MIRA],
			frameImage: "https://img/frame.png",
		});

		expect(submitted()?.body?.content).toEqual([
			{
				type: "text",
				text: "@Image 3 as the first frame. @Audio1 defines @Image 1's vocal timbre, pitch, and speech cadence. @Image 1 waves at @Image 2",
			},
			image(avatar("Sol")),
			image(avatar("Mira")),
			image("https://img/frame.png"),
			{
				type: "audio_url",
				audio_url: { url: SOL.voice.url },
				role: "reference_audio",
			},
		]);
	});

	it("shows Flash fewer reference images than Seedance 2.5", async () => {
		const characterAssets = Array.from({ length: 40 }, (_, i) => ({
			name: `C${i}`,
			avatarUrl: avatar(`C${i}`),
		}));
		const imagesSent = async (params: Record<string, unknown>) => {
			await submit({ characterAssets, ...params });
			const content = submitted()?.body?.content as { type: string }[];
			return content.filter(({ type }) => type === "image_url").length;
		};

		expect(await imagesSent({ model: FLASH, resolution: "720p" })).toBeLessThan(
			await imagesSent({}),
		);
	});

	it("names ModelArk's own complaint when it refuses the task", async () => {
		answer = () =>
			Response.json(
				{
					error: {
						code: "InvalidParameter",
						message: "role must be specified for image contents",
					},
				},
				{ status: 400 },
			);

		await expect(submit({ prompt: "a sunset" })).rejects.toThrow(
			"BytePlus: role must be specified for image contents",
		);
	});

	it("says the status when a refusal carries no reason", async () => {
		answer = () => new Response("bad gateway", { status: 502 });

		await expect(submit({ prompt: "a sunset" })).rejects.toThrow(
			"BytePlus: answered 502",
		);
	});

	describe("poll", () => {
		const { upload } = spyBundleStore();

		const poll = (task: Record<string, unknown>) => {
			answer = () => Response.json(task);
			return new BytePlusVideo("ark-key").poll("cgt-1", {
				prompt: "a sunset",
				model: SEEDANCE,
				duration: 12,
				resolution: "1080p",
			});
		};

		it.each(["queued", "running"])(
			"is pending while the task is %s",
			async (status) => {
				await expect(poll({ status })).resolves.toEqual({ kind: "pending" });
				expect(calls[0]).toMatchObject({
					method: "GET",
					url: `${TASKS}/cgt-1`,
				});
				expect(upload).not.toHaveBeenCalled();
			},
		);

		it("fails a failed task with ModelArk's reason", async () => {
			await expect(
				poll({ status: "failed", error: { code: "x", message: "flagged" } }),
			).rejects.toThrow("BytePlus: flagged");
		});

		it.each(["cancelled", "expired"])("fails a %s task", async (status) => {
			await expect(poll({ status })).resolves.toEqual({ kind: "failed" });
		});

		const succeeded = (completion_tokens: number) =>
			poll({
				status: "succeeded",
				content: { video_url: "https://ark.media/out.mp4" },
				usage: { completion_tokens },
			});

		it("stores the video", async () => {
			await succeeded(246_000);

			expect(upload).toHaveBeenCalledWith(
				"video",
				"byteplus",
				[expect.objectContaining({ url: "https://ark.media/out.mp4" })],
				{ jobId: "cgt-1", durationSec: 12 },
			);
		});

		it("bills the tokens ModelArk reports", async () => {
			const cost = async (tokens: number) => {
				const result = await succeeded(tokens);
				return result.kind === "ready" ? result.costUsd : NaN;
			};

			const single = await cost(246_000);
			expect(single).toBeGreaterThan(0);
			expect(await cost(492_000)).toBeCloseTo(single * 2);
		});
	});

	it.each([
		[200, { ok: true }],
		[401, rejected],
	])("reads a %i from ModelArk as the key's status", async (status, result) => {
		answer = () => new Response("{}", { status });

		await expect(new BytePlusVideo("ark-key").validate()).resolves.toEqual(
			result,
		);
		expect(calls[0]?.url).toBe(`${TASKS}?page_size=1`);
	});
});
