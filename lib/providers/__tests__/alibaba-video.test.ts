import sum from "lodash/sum";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../audio-cut", async (importOriginal) => ({
	...(await importOriginal<typeof import("../audio-cut")>()),
	cutVoice: async (
		voice: { url: string; durationSec: number },
		seconds: number,
	) =>
		seconds < voice.durationSec
			? { url: `${voice.url}?cut=${seconds}`, durationSec: seconds }
			: voice,
}));

import { PROVIDER_CATALOG } from "@/lib/connectors/provider-catalog";
import { rejected } from "../validate";
import { AlibabaVideo } from "../video/alibaba";
import { spyBundleStore } from "./_bundle-store";

type Call = {
	method: string;
	url: string;
	headers: Headers;
	body?: Record<string, unknown>;
};

let calls: Call[] = [];
let answer: (call: Call) => Response;

const created = () =>
	Response.json({
		output: { task_status: "PENDING", task_id: "task-1" },
		request_id: "r",
	});

beforeEach(() => {
	calls = [];
	answer = created;
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			const call = {
				method: (init?.method ?? "GET").toUpperCase(),
				url: String(url),
				headers: new Headers(init?.headers),
				body: init?.body ? JSON.parse(String(init.body)) : undefined,
			};
			calls.push(call);
			return answer(call);
		}),
	);
});

const KEY = "llm-ws1:sk-secret";
const HOST = "https://llm-ws1.ap-southeast-1.maas.aliyuncs.com";

const avatar = (name: string) => `https://img/${name}.png`;
const voice = (name: string, durationSec = 6) => ({
	url: `https://audio/${name}.mp3`,
	durationSec,
});
const SOL = { name: "Sol", avatarUrl: avatar("Sol"), voice: voice("sol") };
const MIRA = { name: "Mira", avatarUrl: avatar("Mira") };

const submitted = () => calls.at(-1);

const submit = (params: Record<string, unknown>) =>
	new AlibabaVideo(KEY).submit({
		prompt: "{{Sol}} waves at {{Mira}}",
		model: "wan3.0-video",
		duration: 5,
		resolution: "720p",
		width: 1280,
		height: 720,
		...params,
	});

describe("AlibabaVideo", () => {
	describe("submit", () => {
		it("queues text-to-video on the workspace's own host, asynchronously", async () => {
			await expect(submit({ prompt: "a sunset" })).resolves.toBe("task-1");

			const call = submitted();
			expect(call).toMatchObject({
				method: "POST",
				url: `${HOST}/api/v1/services/aigc/video-generation/video-synthesis`,
				body: {
					model: "wan3.0-video",
					input: { prompt: "a sunset" },
					parameters: { resolution: "720P", ratio: "16:9", duration: 5 },
				},
			});
			expect(call?.body?.input).not.toHaveProperty("media");
			expect(call?.headers.get("authorization")).toBe("Bearer sk-secret");
			expect(call?.headers.get("x-dashscope-async")).toBe("enable");
		});

		it("asks for portrait when the shot is taller than wide", async () => {
			await submit({ prompt: "a sunset", width: 720, height: 1280 });

			expect(submitted()?.body?.parameters).toMatchObject({ ratio: "9:16" });
		});

		it("opens on a start frame alone, its aspect from the frame, as Wan takes no references with it", async () => {
			await submit({
				frameImage: "https://img/frame.png",
				characterAssets: [SOL, MIRA],
				referenceImages: ["https://img/ref.png"],
			});

			expect(submitted()?.body).toMatchObject({
				input: {
					prompt: "Sol waves at Mira",
					media: [{ type: "first_frame", url: "https://img/frame.png" }],
				},
				parameters: { ratio: "adaptive" },
			});
		});

		it("names each pictured character by its image, and each voice by its audio", async () => {
			await submit({
				characterAssets: [SOL, MIRA],
				referenceImages: ["https://img/ref.png"],
				continuityFrames: ["https://img/prev.png"],
			});

			expect(submitted()?.body?.input).toEqual({
				prompt:
					"Image 1 speaks in the voice of Audio 1. Image 1 waves at Image 2",
				media: [
					{ type: "reference_image", url: avatar("Sol") },
					{ type: "reference_image", url: avatar("Mira") },
					{ type: "reference_image", url: "https://img/ref.png" },
					{ type: "reference_image", url: "https://img/prev.png" },
					{ type: "reference_audio", url: SOL.voice.url },
				],
			});
		});

		it("keeps to ten images and five voices, cut to run under fifteen seconds in all", async () => {
			const cast = Array.from({ length: 12 }, (_, i) => ({
				name: `C${i}`,
				avatarUrl: avatar(`C${i}`),
				voice: voice(`c${i}`, i === 0 ? 0.5 : 6),
			}));
			await submit({ prompt: "{{C1}} talks", characterAssets: cast });

			const { media } = submitted()?.body?.input as {
				media: { type: string; url: string }[];
			};
			const of = (type: string) =>
				media.filter((item) => item.type === type).map(({ url }) => url);
			expect(of("reference_image")).toHaveLength(10);
			const cuts = of("reference_audio").map((url) => url.split("?cut="));
			expect(cuts.map(([url]) => url)).toEqual(
				["c1", "c2", "c3", "c4", "c5"].map((name) => voice(name).url),
			);
			expect(sum(cuts.map(([, seconds]) => Number(seconds)))).toBeLessThan(15);
		});

		it("surfaces Model Studio's own reason when it refuses", async () => {
			answer = () =>
				Response.json(
					{
						code: "InvalidApiKey",
						message: "Invalid API-key provided.",
						request_id: "r",
					},
					{ status: 401 },
				);

			await expect(submit({ prompt: "a sunset" })).rejects.toThrow(
				"Alibaba Cloud: Invalid API-key provided.",
			);
		});

		it("refuses a model it does not serve", async () => {
			await expect(submit({ model: "wan2.6-t2v" })).rejects.toThrow(
				'Alibaba Cloud has no video model "wan2.6-t2v"',
			);
		});
	});

	describe("poll", () => {
		const { upload } = spyBundleStore();

		const poll = (
			task: Record<string, unknown>,
			model = "wan3.0-video-prime",
		) => {
			answer = () => Response.json({ request_id: "r", ...task });
			return new AlibabaVideo(KEY).poll("task-1", {
				prompt: "a sunset",
				model,
				duration: 10,
				resolution: "1080p",
			});
		};

		it.each(["PENDING", "RUNNING"])(
			"is pending while the task is %s",
			async (task_status) => {
				await expect(
					poll({ output: { task_id: "task-1", task_status } }),
				).resolves.toEqual({ kind: "pending" });
				expect(calls[0]?.url).toBe(`${HOST}/api/v1/tasks/task-1`);
				expect(upload).not.toHaveBeenCalled();
			},
		);

		it("fails a failed task with Model Studio's reason", async () => {
			await expect(
				poll({
					output: {
						task_id: "task-1",
						task_status: "FAILED",
						code: "InvalidParameter",
						message: "The size is not supported.",
					},
				}),
			).rejects.toThrow("Alibaba Cloud: The size is not supported.");
		});

		it.each(["CANCELED", "UNKNOWN"])(
			"fails a task that is %s, naming its status",
			async (task_status) => {
				await expect(
					poll({ output: { task_id: "task-1", task_status } }),
				).rejects.toThrow(`Alibaba Cloud: task ${task_status}`);
			},
		);

		const succeeded = (served_model?: string, seconds = 8) => ({
			output: {
				task_id: "task-1",
				task_status: "SUCCEEDED",
				video_url: "https://dashscope-result/out.mp4",
			},
			usage: {
				served_model,
				video_count: 1,
				duration: seconds,
				SR: 1080,
				output_video_duration: seconds,
				input_video_duration: 0,
				fps: 30,
				ratio: "16:9",
			},
		});

		const costOf = async (
			served_model?: string,
			seconds?: number,
			model?: string,
		) => {
			const result = await poll(succeeded(served_model, seconds), model);
			return result.kind === "ready" ? result.costUsd : undefined;
		};

		it("stores the video it made, for as long as it runs", async () => {
			await poll(succeeded("wan3.0-video-prime"));

			expect(upload).toHaveBeenCalledWith(
				"video",
				"alibaba",
				[expect.objectContaining({ url: "https://dashscope-result/out.mp4" })],
				{ jobId: "task-1", durationSec: 8 },
			);
		});

		it("prices the seconds it made", async () => {
			const eight = await costOf("wan3.0-video-prime", 8);

			expect(eight).toBeGreaterThan(0);
			expect(await costOf("wan3.0-video-prime", 16)).toBeCloseTo(
				2 * (eight ?? 0),
			);
		});

		it("prices a Wan 3.0 task, which names no served model, as Wan 3.0", async () => {
			expect(await costOf(undefined, 8, "wan3.0-video")).toBe(
				await costOf("wan3.0-video", 8),
			);
		});

		it("bills a Prime task Wan 3.0 ran at Wan 3.0's lower price", async () => {
			expect(await costOf("wan3.0-video")).toBeLessThan(
				(await costOf("wan3.0-video-prime")) ?? 0,
			);
		});
	});

	describe("validate", () => {
		it("lists models on the workspace's host with the key", async () => {
			answer = () => Response.json({ output: { models: [] } });

			await expect(new AlibabaVideo(KEY).validate()).resolves.toEqual({
				ok: true,
			});
			expect(calls[0]?.url).toBe(`${HOST}/api/v1/models?page_size=1`);
			expect(calls[0]?.headers.get("authorization")).toBe("Bearer sk-secret");
		});

		it("rejects a key Model Studio turns away", async () => {
			answer = () => new Response("{}", { status: 401 });

			await expect(new AlibabaVideo(KEY).validate()).resolves.toEqual(rejected);
		});

		it.each(["sk-secret", "llm-ws1:", "bad host/:sk-secret"])(
			"asks for the workspace and key pair without calling out, given %j",
			async (key) => {
				const result = await new AlibabaVideo(key).validate();
				expect(result.ok || result.error).toContain(
					PROVIDER_CATALOG.alibaba.keyFormat,
				);
				expect(calls).toHaveLength(0);
			},
		);
	});
});
