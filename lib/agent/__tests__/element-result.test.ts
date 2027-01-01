import { describe, expect, it, vi } from "vitest";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { references, stored } from "@/lib/canvas/__tests__/_assets";
import { toCaption } from "@/lib/captions/word-captions";
import {
	readyGeneration,
	generationOf,
} from "@/lib/generation/__tests__/_generations";
import { failedOutcome } from "@/lib/generation/element-generation";
import { elementResult } from "../element-result";

const { SHEETS, contactSheets } = vi.hoisted(() => {
	const SHEETS = [{ url: "https://img/sheet.jpg" }];
	return { SHEETS, contactSheets: vi.fn(async () => SHEETS) };
});
vi.mock("../contact-sheets", () => ({ contactSheets }));
const video = vi.hoisted(() => ({ lengthSec: 6 }));
const captureFrames = vi.hoisted(() =>
	vi.fn(async (_url: string, frames: readonly string[]) =>
		frames.map((frame) => `https://img/${frame}.jpg`),
	),
);
const decodeFrames = vi.hoisted(() =>
	vi.fn(
		async (
			_url: string,
			timesIn: (lengthSec: number) => number[],
			_edgePx?: number,
		) =>
			timesIn(video.lengthSec).map((atSec) => ({
				atSec,
				canvas: { width: 1280, height: 720 },
			})),
	),
);
const toJpeg = vi.hoisted(() =>
	vi.fn(async () => new Blob(["jpeg"], { type: "image/jpeg" })),
);
const uploadFile = vi.hoisted(() =>
	vi.fn(async (_kind: string, file: File) => `https://img/${file.name}`),
);
vi.mock("@/lib/connectors/video/capture-frames", () => ({
	captureFrames,
	decodeFrames,
	toJpeg,
}));
vi.mock("@/lib/upload/upload-file", () => ({ uploadFile }));

const image = createCanvasElement("image");
const wolf = "https://example.com/wolf.jpg";

describe("elementResult", () => {
	it.each([
		[
			"a generated image",
			image,
			readyGeneration({ imageUrl: wolf, durationSec: 0 }),
		],
		[
			"an uploaded avatar",
			createCanvasElement("asset_avatar"),
			readyGeneration(
				{ imageUrl: wolf, durationSec: 0, uploaded: true },
				{ pinned: true },
			),
		],
	] as const)("hands over %s", async (_, element, state) => {
		await expect(elementResult(element, state)).resolves.toEqual({
			ok: true,
			view: {
				durationSec: 0,
				images: [{ url: wolf }],
				words: [],
			},
		});
	});

	it("hands over every uploaded reference image", async () => {
		const urls = [stored("wolf.jpg"), stored("fox.jpg")];

		await expect(
			elementResult(references(...urls), generationOf()),
		).resolves.toMatchObject({
			ok: true,
			view: { images: urls.map((url) => ({ url })) },
		});
	});

	it("shows a video as contact sheets of all of it, and its last frame", async () => {
		const videoUrl = "https://example.com/wolf.mp4";

		await expect(
			elementResult(
				createCanvasElement("video"),
				readyGeneration({ videoUrl, durationSec: 6 }),
			),
		).resolves.toEqual({
			ok: true,
			view: {
				durationSec: 6,
				images: [],
				video: { contactSheets: SHEETS, lastFrameUrl: "https://img/last.jpg" },
				words: [],
			},
		});
		expect(contactSheets).toHaveBeenLastCalledWith(videoUrl, 0, undefined);
	});

	it("shows a clip of a long video from its trim start to its cut, where the next video opens", async () => {
		const videoUrl = "https://example.com/fox.mp4";

		await expect(
			elementResult(
				createCanvasElement("video", {
					attrs: { trimStart: "600", trimEnd: "608" },
				}),
				readyGeneration({ videoUrl, durationSec: 1200 }),
			),
		).resolves.toMatchObject({ view: { durationSec: 1200 } });
		expect(contactSheets).toHaveBeenLastCalledWith(videoUrl, 600, 608);
		expect(captureFrames).toHaveBeenLastCalledWith(videoUrl, ["last"], 608);
	});

	it("returns full-size frames at source-video timestamps instead of contact sheets, including on trimmed clips", async () => {
		const videoUrl = "https://example.com/fox.mp4";
		video.lengthSec = 1200;
		contactSheets.mockClear();
		captureFrames.mockClear();

		await expect(
			elementResult(
				createCanvasElement("video", {
					attrs: { trimStart: "600", trimEnd: "608" },
				}),
				readyGeneration({ videoUrl, durationSec: 1200 }),
				[601.5, 606],
			),
		).resolves.toEqual({
			ok: true,
			view: {
				durationSec: 1200,
				images: [],
				video: {
					frames: [
						{ atSec: 601.5, url: "https://img/frame-601.5.jpg" },
						{ atSec: 606, url: "https://img/frame-606.jpg" },
					],
				},
				words: [],
			},
		});
		expect(decodeFrames).toHaveBeenLastCalledWith(
			videoUrl,
			expect.any(Function),
		);
		expect(decodeFrames.mock.lastCall?.[2]).toBeUndefined();
		expect(contactSheets).not.toHaveBeenCalled();
		expect(captureFrames).not.toHaveBeenCalled();
	});

	it.each([
		[-1, "-1.00s is outside the video (6.00s long)."],
		[6, "6.00s is outside the video (6.00s long)."],
		[9.5, "9.50s is outside the video (6.00s long)."],
	])(
		"fails with the video's length when %s is outside the video",
		async (atSec, message) => {
			video.lengthSec = 6;

			await expect(
				elementResult(
					createCanvasElement("video"),
					readyGeneration({
						videoUrl: "https://example.com/wolf.mp4",
						durationSec: 6,
					}),
					[atSec],
				),
			).rejects.toThrow(message);
		},
	);

	it.each([
		[
			"a voice line with every word and when it is said",
			createCanvasElement("speech"),
			[toCaption("hello", 0, 0.4), toCaption("there", 0.5, 1.1)],
		],
		["music with no words", createCanvasElement("music"), undefined],
	] as const)("shows %s as its length", async (_, element, words) => {
		await expect(
			elementResult(
				element,
				readyGeneration({
					audioUrl: "https://example.com/sound.mp3",
					durationSec: 1.2,
					textTimestamps: words && [...words],
				}),
			),
		).resolves.toEqual({
			ok: true,
			view: {
				durationSec: 1.2,
				images: [],
				words: words ?? [],
			},
		});
	});

	it.each([
		[
			"an image not drawn yet",
			image,
			generationOf(),
			"has not been generated yet",
		],
		[
			"an image still generating",
			image,
			generationOf(undefined, { state: "generating", startedAt: 1 }),
			"is still generating",
		],
		[
			"an image whose generation failed, with the failure's words",
			image,
			generationOf(failedOutcome("The provider rejected this key.")),
			"failed to generate: The provider rejected this key.",
		],
		[
			"an upload holding nothing",
			image,
			readyGeneration({ durationSec: 0, uploaded: true }, { pinned: true }),
			"has an empty upload",
		],
		[
			"reference images never uploaded",
			references(),
			generationOf(),
			"has no reference images uploaded",
		],
		[
			"an asset that generates nothing",
			createCanvasElement("asset_style"),
			generationOf(),
			"is of type asset_style, which generates nothing",
		],
	] as const)("explains %s", async (_, element, state, reason) => {
		await expect(elementResult(element, state)).resolves.toEqual({
			ok: false,
			reason,
		});
	});
});
