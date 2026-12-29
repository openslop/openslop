import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/utils", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/utils")>()),
	sleep: async () => {},
}));

import { BflImage } from "../image/bfl";
import { rejected } from "../validate";
import { spyBundleStore } from "./_bundle-store";

const POLLING_URL = "https://api.eu.bfl.ai/v1/get_result?id=task-1";
const SAMPLE = "https://delivery.eu.bfl.ai/sample";

type Call = {
	method: string;
	url: string;
	key: string | null;
	body?: Record<string, unknown>;
};

let calls: Call[] = [];
let submission: () => Response;
let polls: (() => Response)[];

const task = (status: string, httpStatus = 200, result: unknown = null) =>
	Response.json({ id: "task-1", status, result }, { status: httpStatus });

const ready = () => task("Ready", 200, { sample: SAMPLE });

beforeEach(() => {
	calls = [];
	submission = () =>
		Response.json({ id: "task-1", polling_url: POLLING_URL, cost: 4.8 });
	polls = [ready];
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			const method = init?.method ?? "GET";
			calls.push({
				method,
				url: String(url),
				key: new Headers(init?.headers).get("x-key"),
				body: init?.body ? JSON.parse(String(init.body)) : undefined,
			});
			const answer = method === "POST" ? submission : polls.shift();
			if (!answer) throw new Error("Polled after the task was done");
			return answer();
		}),
	);
});

const generate = (params: Record<string, unknown> = {}) =>
	new BflImage("bfl-key").generate({
		prompt: "a cat",
		model: "flux-3-image",
		...params,
	});

const sent = () => calls[0]?.body;

const urls = (count: number) =>
	Array.from({ length: count }, (_, i) => `https://img/${i + 1}.png`);

describe("BflImage", () => {
	const { upload } = spyBundleStore();

	it("stores the finished image, priced from the credits it cost", async () => {
		const { output, costUsd } = await generate();

		expect(calls[0]).toEqual({
			method: "POST",
			url: "https://api.bfl.ai/v1/flux-3-image",
			key: "bfl-key",
			body: { prompt: "a cat", width: 1280, height: 720 },
		});
		expect(upload).toHaveBeenCalledWith(
			"image",
			"bfl",
			[
				{
					key: "image",
					filename: "output.png",
					url: SAMPLE,
					contentType: "image/png",
				},
			],
			undefined,
		);
		expect(output.result.image).toBe("output.png");
		expect(costUsd).toBeCloseTo(0.048);
	});

	it("prices a finished task from the cost it settled at", async () => {
		submission = () =>
			Response.json({ id: "task-1", polling_url: POLLING_URL });
		polls = [
			() =>
				Response.json({
					id: "task-1",
					status: "Ready",
					result: { sample: SAMPLE },
					cost: 6,
				}),
		];

		const { costUsd } = await generate();

		expect(costUsd).toBeCloseTo(0.06);
	});

	it("renders at the size asked for", async () => {
		await generate({ width: 1152, height: 2048 });

		expect(sent()).toMatchObject({ width: 1152, height: 2048 });
	});

	it("points each character at its avatar by position, ahead of the other references", async () => {
		const RED = { name: "Red", avatarUrl: "https://img/red.png" };
		const WOLF = { name: "Wolf", avatarUrl: "https://img/wolf.png" };
		const GRANNY = { name: "Granny" };
		await generate({
			prompt: "{{Red}} hands {{Wolf}} a cup and {{Granny}} smiles",
			characterAssets: [RED, GRANNY, WOLF],
			referenceImages: ["https://img/style.png"],
		});

		expect(sent()).toMatchObject({
			prompt: "Image 1 hands Image 2 a cup and Granny smiles",
			images: [RED.avatarUrl, WOLF.avatarUrl, "https://img/style.png"],
		});
	});

	it("sends FLUX 3 at most ten references", async () => {
		await generate({ referenceImages: urls(12) });

		expect(sent()?.images).toEqual(urls(10));
	});

	it("sends FLUX 3.1 its references as a list and asks for JPEG", async () => {
		const { output } = await generate({
			model: "flux-3.1-image",
			referenceImages: urls(12),
		});

		expect(calls[0]?.url).toBe("https://api.bfl.ai/v1/flux-3.1-image");
		expect(sent()).toEqual({
			prompt: "a cat",
			width: 1280,
			height: 720,
			output_format: "jpeg",
			images: urls(10),
		});
		expect(output.result.image).toBe("output.jpg");
	});

	it.each(["flux-2-pro", "flux-2-max"])(
		"numbers %s's references and asks for its format",
		async (model) => {
			await generate({ model, referenceImages: urls(2) });

			expect(calls[0]?.url).toBe(`https://api.bfl.ai/v1/${model}`);
			expect(sent()).toEqual({
				prompt: "a cat",
				width: 1280,
				height: 720,
				output_format: "jpeg",
				input_image: "https://img/1.png",
				input_image_2: "https://img/2.png",
			});
		},
	);

	it("sends FLUX.2 at most eight references, naming only the characters it sees", async () => {
		const cast = urls(9).map((avatarUrl, i) => ({ name: `C${i}`, avatarUrl }));
		await generate({
			model: "flux-2-pro",
			prompt: "{{C7}} meets {{C8}}",
			characterAssets: cast,
		});

		expect(sent()).toMatchObject({
			prompt: "Image 8 meets C8",
			input_image_8: "https://img/8.png",
		});
		expect(sent()).not.toHaveProperty("input_image_9");
	});

	it("labels the file with the format asked for", async () => {
		const { output } = await generate({ model: "flux-2-pro", format: "webp" });

		expect(sent()).toMatchObject({ output_format: "webp" });
		expect(output.result.image).toBe("output.webp");
	});

	it("polls the URL it was given until the task is done", async () => {
		polls = [
			() => task("Pending"),
			() => task("Reasoning"),
			() => task("Generating"),
			ready,
		];

		await generate();

		expect(calls.slice(1)).toEqual(
			Array(4).fill({ method: "GET", url: POLLING_URL, key: "bfl-key" }),
		);
	});

	it("rides out dropped polls and an outage", async () => {
		polls = [
			() => {
				throw new TypeError("fetch failed");
			},
			() => new Response("bad gateway", { status: 502 }),
			ready,
		];

		await expect(generate()).resolves.toMatchObject({
			output: { result: { image: "output.png" } },
		});
	});

	it.each([
		["Request Moderated", 200],
		["Content Moderated", 200],
		["Error", 503],
		["Task not found", 404],
	])("fails a task that ends in %s, answered %i", async (status, code) => {
		polls = [() => task(status, code)];

		await expect(generate()).rejects.toThrow(`Black Forest Labs: ${status}`);
		expect(calls).toHaveLength(2);
	});

	it.each([
		["Insufficient credits", 402, "Black Forest Labs: Insufficient credits"],
		[
			[{ loc: ["body", "width"], msg: "too small" }],
			422,
			'Black Forest Labs: [{"loc":["body","width"],"msg":"too small"}]',
		],
	])(
		"surfaces the reason a request is refused",
		async (detail, status, message) => {
			submission = () => Response.json({ detail }, { status });

			await expect(generate()).rejects.toThrow(message);
		},
	);

	it("falls back to the status when a refusal gives no reason", async () => {
		submission = () => new Response("oops", { status: 500 });

		await expect(generate()).rejects.toThrow("Black Forest Labs: 500");
	});

	it("refuses a model it does not serve", async () => {
		await expect(generate({ model: "flux-dev" })).rejects.toThrow(
			'Black Forest Labs has no image model "flux-dev"',
		);
		expect(calls).toHaveLength(0);
	});

	describe("validate", () => {
		const validate = (status: number) => {
			polls = [() => Response.json({}, { status })];
			return new BflImage("bfl-key").validate();
		};

		it("reads the balance with the key", async () => {
			await expect(validate(200)).resolves.toEqual({ ok: true });
			expect(calls).toEqual([
				{ method: "GET", url: "https://api.bfl.ai/v1/credits", key: "bfl-key" },
			]);
		});

		it.each([403, 422])("rejects a key answered %i", async (status) => {
			await expect(validate(status)).resolves.toEqual(rejected);
		});

		it("gives no verdict on an outage", async () => {
			await expect(validate(503)).rejects.toThrow("503");
		});
	});
});
