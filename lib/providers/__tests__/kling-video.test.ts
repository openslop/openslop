import { beforeEach, describe, expect, it, vi } from "vitest";
import { rejected } from "../validate";
import { KlingVideo } from "../video/kling";
import { spyBundleStore } from "./_bundle-store";

const HOST = "https://api-singapore.klingai.com";

type Call = { method: string; url: string; body?: Record<string, unknown> };

let calls: Call[] = [];
let answer: (call: Call) => Response;

const created = () => Response.json({ code: 0, data: { id: "task-1" } });

beforeEach(() => {
	calls = [];
	answer = created;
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
const SOL = {
	name: "Sol",
	avatarUrl: avatar("Sol"),
	voice: { url: "https://audio/sol.mp3", durationSec: 6 },
};
const MIRA = { name: "Mira", avatarUrl: avatar("Mira") };

const submitted = () => calls.at(-1);

const REQUEST = {
	prompt: "{{Sol}} waves at {{Mira}}",
	model: "kling-4.0",
	duration: 8,
	resolution: "1080p",
	width: 1920,
	height: 1080,
} as const;

const kling = () => new KlingVideo("kling-key");

const submit = (params: Record<string, unknown>) =>
	kling().submit({ ...REQUEST, ...params });

const settings = { resolution: "1080p", aspect_ratio: "16:9", duration: 8 };

describe("KlingVideo", () => {
	it("creates an omni task with the model in the path and the key as bearer", async () => {
		await expect(submit({ prompt: "a sunset" })).resolves.toBe("task-1");

		expect(submitted()).toEqual({
			method: "POST",
			url: `${HOST}/omni-video/kling-4.0`,
			body: { contents: [{ type: "prompt", text: "a sunset" }], settings },
		});
		const init = vi.mocked(fetch).mock.calls[0]?.[1];
		expect(new Headers(init?.headers).get("authorization")).toBe(
			"Bearer kling-key",
		);
	});

	it("asks for portrait when the shot is taller than wide", async () => {
		await submit({ prompt: "a sunset", width: 1080, height: 1920 });

		expect(submitted()?.body?.settings).toMatchObject({ aspect_ratio: "9:16" });
	});

	it("sends its cast as images the prompt names, leaving voices out", async () => {
		await submit({
			characterAssets: [SOL, MIRA],
			referenceImages: ["https://img/ref.png"],
		});

		expect(submitted()?.body?.contents).toEqual([
			{ type: "prompt", text: "@image_1 waves at @image_2" },
			{ type: "refer_image", url: avatar("Sol"), id: "image_1" },
			{ type: "refer_image", url: avatar("Mira"), id: "image_2" },
			{ type: "refer_image", url: "https://img/ref.png", id: "image_3" },
		]);
	});

	it("puts the start frame before the other images and lets it set the aspect ratio", async () => {
		await submit({
			characterAssets: [MIRA],
			frameImage: "https://img/frame.png",
		});

		expect(submitted()?.body).toEqual({
			contents: [
				{ type: "prompt", text: "Sol waves at @image_1" },
				{
					type: "first_frame",
					url: "https://img/frame.png",
					id: "first_frame",
				},
				{ type: "refer_image", url: avatar("Mira"), id: "image_1" },
			],
			settings: { ...settings, aspect_ratio: "adaptive" },
		});
	});

	it("names every character it sends beside a start frame", async () => {
		const names = ["Ana", "Ben", "Cleo", "Dev"];
		await submit({
			prompt: names.map((name) => `{{${name}}}`).join(" "),
			characterAssets: names.map((name) => ({ name, avatarUrl: avatar(name) })),
			frameImage: "https://img/frame.png",
		});

		expect(submitted()?.body?.contents).toMatchObject([
			{ type: "prompt", text: "@image_1 @image_2 @image_3 @image_4" },
			{ type: "first_frame" },
			...names.map((name, i) => ({
				url: avatar(name),
				id: `image_${i + 1}`,
			})),
		]);
	});

	it("surfaces Kling's reason when it refuses a task", async () => {
		answer = () =>
			Response.json(
				{ code: 1102, message: "Resource pack exhausted" },
				{ status: 429 },
			);

		await expect(submit({ prompt: "a sunset" })).rejects.toThrow(
			"Kling: Resource pack exhausted",
		);
	});

	describe("poll", () => {
		const upload = spyBundleStore().upload;
		const poll = (duration: number = REQUEST.duration) =>
			kling().poll("task-1", { ...REQUEST, duration });
		const task = (status: string, details?: Record<string, unknown>) => () =>
			Response.json({ code: 0, data: [{ id: "task-1", status, ...details }] });
		const succeeded = task("succeeded", {
			outputs: [{ type: "video", url: "https://kling/out.mp4", duration: "8" }],
		});

		it("asks for the task by id and waits while it runs", async () => {
			answer = task("processing");

			await expect(poll()).resolves.toEqual({ kind: "pending" });
			expect(submitted()).toMatchObject({
				method: "GET",
				url: `${HOST}/tasks?task_ids=task-1`,
			});
		});

		it("fails a task Kling failed, with Kling's reason", async () => {
			answer = task("failed", { message: "content flagged" });

			await expect(poll()).rejects.toThrow("Kling: content flagged");
		});

		it("stores the finished video", async () => {
			answer = succeeded;

			await expect(poll()).resolves.toMatchObject({
				kind: "ready",
				asset: { metadata: { jobId: "task-1", durationSec: 8 } },
			});
			expect(upload.mock.calls[0]?.[2]).toEqual([
				expect.objectContaining({ url: "https://kling/out.mp4" }),
			]);
		});

		it("bills by the second", async () => {
			answer = succeeded;
			const costOf = async (duration: number) => {
				const result = await poll(duration);
				return result.kind === "ready" ? result.costUsd : undefined;
			};

			const short = await costOf(8);
			expect(short).toBeGreaterThan(0);
			expect(await costOf(16)).toBeCloseTo(2 * (short ?? 0));
		});
	});

	describe("validate", () => {
		it("lists one task with the key", async () => {
			answer = () => Response.json({ code: 0, data: [] });

			await expect(kling().validate()).resolves.toEqual({ ok: true });
			expect(submitted()).toEqual({
				method: "POST",
				url: `${HOST}/tasks`,
				body: { limit: 1 },
			});
		});

		it("rejects a key Kling refuses", async () => {
			answer = () => new Response(null, { status: 401 });

			await expect(kling().validate()).resolves.toEqual(rejected);
		});
	});
});
