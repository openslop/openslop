import { describe, expect, it } from "vitest";
import { toCaption } from "@/lib/captions/word-captions";
import { describeResult, shownUrls } from "../view-result";

describe("describeResult", () => {
	it("names an image by its URL", () => {
		expect(
			describeResult({
				durationSec: 0,
				images: [{ url: "https://example.com/wolf.jpg" }],
				words: [],
			}),
		).toBe("image: https://example.com/wolf.jpg");
	});

	it("gives a video its length, its contact sheets and its last frame", () => {
		expect(
			describeResult({
				durationSec: 6,
				images: [],
				video: {
					contactSheets: [
						{ url: "https://example.com/opening.jpg" },
						{ url: "https://example.com/ending.jpg" },
					],
					lastFrameUrl: "https://example.com/last.jpg",
				},
				words: [],
			}),
		).toBe(
			[
				"6.00s long",
				"contact sheet: https://example.com/opening.jpg",
				"contact sheet: https://example.com/ending.jpg",
				"last frame: https://example.com/last.jpg",
			].join("\n"),
		);
	});

	it("lists full-size requested frames with their times and URLs", () => {
		const view = {
			durationSec: 10,
			images: [],
			video: {
				frames: [
					{ atSec: 2, url: "https://example.com/frame-2.jpg" },
					{ atSec: 7.5, url: "https://example.com/frame-7.5.jpg" },
				],
			},
			words: [],
		};

		expect(describeResult(view)).toBe(
			[
				"10.00s long",
				"frame at 2.00s: https://example.com/frame-2.jpg",
				"frame at 7.50s: https://example.com/frame-7.5.jpg",
			].join("\n"),
		);
		expect(shownUrls(view)).toEqual([
			"https://example.com/frame-2.jpg",
			"https://example.com/frame-7.5.jpg",
		]);
	});

	it("lists every word with when it is said", () => {
		expect(
			describeResult({
				durationSec: 1.2,
				images: [],
				words: [toCaption("hello", 0, 0.44), toCaption("there", 0.46, 1.1)],
			}),
		).toBe(
			["1.20s long", "[0.00s-0.44s] hello", "[0.46s-1.10s] there"].join("\n"),
		);
	});
});
