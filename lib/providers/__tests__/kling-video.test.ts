import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { rejected } from "../validate";
import { KlingVideo, klingToken } from "../video/kling-api";
import { spyBundleStore } from "./_bundle-store";

const HOST = "https://api-singapore.klingai.com";
const KEY = "ak-1:sk-1";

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

const submit = (params: Record<string, unknown>) =>
	new KlingVideo(KEY).submit({ ...REQUEST, ...params });

const settings = { resolution: "1080p", aspect_ratio: "16:9", duration: 8 };

describe("klingToken", () => {
	it("signs an HS256 token issued by the access key with the secret key", () => {
		const token = klingToken(KEY, 1_000);
		const [header, claims, signature] = token.split(".");
		const decode = (part = "") =>
			JSON.parse(Buffer.from(part, "base64url").toString());

		expect(decode(header)).toEqual({ alg: "HS256", typ: "JWT" });
		expect(decode(claims)).toEqual({ iss: "ak-1", exp: 2_800, nbf: 995 });
		expect(signature).toBe(
			createHmac("sha256", "sk-1")
				.update(`${header}.${claims}`)
				.digest("base64url"),
		);
	});
});

describe("KlingVideo", () => {
	it("creates a text-to-video task with the model in the path and a signed token", async () => {
		await expect(submit({ prompt: "a sunset" })).resolves.toBe("task-1");

		expect(submitted()).toEqual({
			method: "POST",
			url: `${HOST}/text-to-video/kling-4.0`,
			body: { prompt: "a sunset", settings },
		});
		const init = vi.mocked(fetch).mock.calls[0]?.[1];
		expect(new Headers(init?.headers).get("authorization")).toMatch(
			/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/,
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

		expect(submitted()).toEqual({
			method: "POST",
			url: `${HOST}/omni-video/kling-4.0`,
			body: {
				contents: [
					{ type: "prompt", text: "@image_1 waves at @image_2" },
					{ type: "refer_image", url: avatar("Sol"), id: "image_1" },
					{ type: "refer_image", url: avatar("Mira"), id: "image_2" },
					{ type: "refer_image", url: "https://img/ref.png", id: "image_3" },
				],
				settings,
			},
		});
	});

	it("pins the start frame and lets it set the aspect ratio", async () => {
		await submit({ prompt: "a sunset", frameImage: "https://img/frame.png" });

		expect(submitted()?.body).toEqual({
			contents: [
				{
					type: "prompt",
					text: "The video starts exactly on @first_frame. a sunset",
				},
				{
					type: "first_frame",
					url: "https://img/frame.png",
					id: "first_frame",
				},
			],
			settings: { ...settings, aspect_ratio: "adaptive" },
		});
	});

	it("runs Flash at 720p on its own path", async () => {
		await submit({
			prompt: "a sunset",
			model: "kling-4.0-flash",
			resolution: "720p",
		});

		expect(submitted()).toMatchObject({
			url: `${HOST}/text-to-video/kling-4.0-flash`,
			body: { settings: { resolution: "720p" } },
		});
	});

	it("refuses a resolution the model can't render", async () => {
		await expect(
			submit({ model: "kling-4.0-flash", resolution: "1080p" }),
		).rejects.toThrow("kling-4.0-flash cannot render 1080p");
	});

	it("surfaces Kling's reason when it refuses a task", async () => {
		answer = () =>
			Response.json({ code: 1102, message: "Account balance not enough" });

		await expect(submit({ prompt: "a sunset" })).rejects.toThrow(
			"Kling: Account balance not enough",
		);
	});

	describe("poll", () => {
		const upload = spyBundleStore().upload;
		const poll = () => new KlingVideo(KEY).poll("task-1", REQUEST);
		const task = (status: string, details?: Record<string, unknown>) => () =>
			Response.json({ code: 0, data: [{ id: "task-1", status, ...details }] });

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

		it("stores the finished video, priced by the seconds Kling made", async () => {
			answer = task("succeeded", {
				outputs: [
					{ type: "video", url: "https://kling/out.mp4", duration: "10" },
				],
			});

			const result = await poll();

			expect(result).toMatchObject({
				kind: "ready",
				asset: { metadata: { jobId: "task-1", durationSec: 10 } },
			});
			expect(result.kind === "ready" && result.costUsd).toBeCloseTo(2.35);
			expect(upload.mock.calls[0]?.[2]).toEqual([
				expect.objectContaining({ url: "https://kling/out.mp4" }),
			]);
		});
	});

	describe("validate", () => {
		it("probes the task list with a signed token", async () => {
			answer = () => Response.json({ code: 0, data: [] });

			await expect(new KlingVideo(KEY).validate()).resolves.toEqual({
				ok: true,
			});
			expect(submitted()?.url).toBe(
				`${HOST}/v1/videos/text2video?pageNum=1&pageSize=1`,
			);
		});

		it("rejects a key Kling refuses", async () => {
			answer = () => new Response(null, { status: 401 });

			await expect(new KlingVideo(KEY).validate()).resolves.toEqual(rejected);
		});

		it("asks for both keys when only one is pasted", async () => {
			await expect(new KlingVideo("ak-only").validate()).resolves.toEqual({
				ok: false,
				error:
					"Paste your Kling access key and secret key as accessKey:secretKey.",
			});
			expect(calls).toEqual([]);
		});
	});
});
