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

const captureFrames = vi.hoisted(() =>
	vi.fn(async (_url: string, frames: readonly string[]) =>
		frames.map((frame) => `https://img/${frame}.jpg`),
	),
);
vi.mock("@/lib/connectors/video/capture-frames", () => ({ captureFrames }));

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

	it("shows a video as frames with their times across its length", async () => {
		const video = createCanvasElement("video");
		const videoUrl = "https://example.com/wolf.mp4";

		await expect(
			elementResult(video, readyGeneration({ videoUrl, durationSec: 6 })),
		).resolves.toEqual({
			ok: true,
			view: {
				durationSec: 6,
				images: [
					{ url: "https://img/first.jpg", at: 0 },
					{ url: "https://img/middle.jpg", at: 3 },
					{ url: "https://img/last.jpg", at: 6 },
				],
				words: [],
			},
		});
		expect(captureFrames).toHaveBeenCalledWith(
			videoUrl,
			expect.anything(),
			undefined,
		);
	});

	it("shows a trimmed video up to its cut, where the next video opens", async () => {
		const video = createCanvasElement("video", {
			attrs: { trimEnd: "4" },
		});
		const videoUrl = "https://example.com/fox.mp4";

		await expect(
			elementResult(video, readyGeneration({ videoUrl, durationSec: 6 })),
		).resolves.toMatchObject({
			view: { durationSec: 6, images: [{ at: 0 }, { at: 2 }, { at: 4 }] },
		});
		expect(captureFrames).toHaveBeenCalledWith(videoUrl, expect.anything(), 4);
	});

	it("times frames within a video shorter than its trim", async () => {
		const video = createCanvasElement("video", { attrs: { trimEnd: "10" } });

		await expect(
			elementResult(
				video,
				readyGeneration({
					videoUrl: "https://example.com/owl.mp4",
					durationSec: 6,
				}),
			),
		).resolves.toMatchObject({
			view: { images: [{ at: 0 }, { at: 3 }, { at: 6 }] },
		});
	});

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
