import { describe, expect, it, vi } from "vitest";
import { toCaption } from "@/lib/captions/word-captions";
import { imageNode } from "@/lib/generation/__tests__/_graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { needsGeneration } from "@/lib/generation/staleness";
import { commitUploaded, uploadedResult } from "../uploaded-result";

const statedDuration = vi.hoisted(() =>
	vi.fn(async (): Promise<number | null> => 7.5),
);
vi.mock("mediabunny", () => ({
	ALL_FORMATS: [],
	UrlSource: class {},
	Input: class {
		getDurationFromMetadata = statedDuration;
		computeDuration = async () => 12;
		dispose() {}
	},
}));

describe("uploadedResult", () => {
	it("shows an image for no time of its own", async () => {
		await expect(
			uploadedResult({ kind: "image", url: "https://blob/a.png" }),
		).resolves.toEqual({
			imageUrl: "https://blob/a.png",
			durationSec: 0,
			uploaded: true,
		});
	});

	it("plays a video for its own length", async () => {
		await expect(
			uploadedResult({ kind: "video", url: "https://blob/a.mp4" }),
		).resolves.toEqual({
			videoUrl: "https://blob/a.mp4",
			durationSec: 7.5,
			uploaded: true,
		});
	});

	it("measures a recording that doesn't state its length", async () => {
		statedDuration.mockResolvedValue(null);

		await expect(
			uploadedResult({ kind: "video", url: "https://blob/screen.webm" }),
		).resolves.toMatchObject({ durationSec: 12 });
	});

	it("plays audio for its own length", async () => {
		await expect(
			uploadedResult({ kind: "audio", url: "https://blob/a.mp3" }),
		).resolves.toEqual({
			audioUrl: "https://blob/a.mp3",
			durationSec: 7.5,
			uploaded: true,
		});
	});

	it("shows a file's saved captions as its words", async () => {
		const captions = [toCaption("hello", 0, 0.4)];

		await expect(
			uploadedResult({ kind: "video", url: "https://blob/a.mp4", captions }),
		).resolves.toEqual({
			videoUrl: "https://blob/a.mp4",
			durationSec: 7.5,
			uploaded: true,
			textTimestamps: captions,
			originalTextTimestamps: captions,
		});
	});
});

describe("commitUploaded", () => {
	it("keeps the upload through Generate All after the project changes", async () => {
		const queue = new GenerationQueue();
		const shot = (style: string) =>
			imageNode("shot", [], { reads: { "the art style": style } });

		await commitUploaded(queue, shot("noir"), {
			kind: "image",
			url: "https://blob/a.png",
		});

		expect(needsGeneration(shot("watercolor"), queue)).toBe(false);
	});
});
