import { describe, expect, it } from "vitest";
import { toCaption } from "@/lib/captions/word-captions";
import { describeResult } from "../view-result";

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

	it("gives a video its length and each frame its time", () => {
		expect(
			describeResult({
				durationSec: 6,
				images: [
					{ url: "https://example.com/first.jpg", at: 0 },
					{ url: "https://example.com/last.jpg", at: 6 },
				],
				words: [],
			}),
		).toBe(
			[
				"6.00s long",
				"frame at 0.00s: https://example.com/first.jpg",
				"frame at 6.00s: https://example.com/last.jpg",
			].join("\n"),
		);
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
