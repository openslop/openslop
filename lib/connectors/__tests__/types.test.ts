import { describe, expect, it } from "vitest";
import { AssetResultSchema, CaptionSchema } from "../types";

const timed = { startMs: 0, endMs: 1, timestampMs: null, confidence: null };

describe("CaptionSchema", () => {
	it("holds a word as spelled", () => {
		expect(CaptionSchema.parse({ ...timed, text: "猫は" }).text).toBe("猫は");
	});

	it("rejects a word padded with spaces, or none", () => {
		expect(CaptionSchema.safeParse({ ...timed, text: " hello" }).success).toBe(
			false,
		);
		expect(CaptionSchema.safeParse({ ...timed, text: "" }).success).toBe(false);
	});
});

describe("AssetResultSchema", () => {
	it.each([
		["the voice a speaker found", { voiceId: "voice-red" }],
		["that the user uploaded it", { uploaded: true }],
	])("keeps %s when a saved result is opened", (_, kept) => {
		const saved = {
			durationSec: 6,
			audioUrl: "https://blob/red.wav",
			...kept,
		};

		expect(AssetResultSchema.parse(saved)).toEqual(saved);
	});

	it("opens a result saved with words in an older shape, uncaptioned but with its audio", () => {
		const saved = {
			durationSec: 2,
			audioUrl: "https://blob/line.wav",
			textTimestamps: [{ ...timed, text: " hello" }],
			originalTextTimestamps: [{ ...timed, text: " hello" }],
		};

		expect(AssetResultSchema.parse(saved)).toEqual({
			durationSec: 2,
			audioUrl: "https://blob/line.wav",
		});
	});
});
