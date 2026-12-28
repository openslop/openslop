import { describe, expect, it } from "vitest";
import { estimateSpeechSec, VIDEO_LENGTH_SPECS } from "../video-length";

describe("VIDEO_LENGTH_SPECS", () => {
	it("budgets a length the words its runtime holds at the speaking rate", () => {
		const { minWords, maxWords, minSec, maxSec } = VIDEO_LENGTH_SPECS["10-15m"];

		expect(estimateSpeechSec(minWords)).toBe(minSec);
		expect(estimateSpeechSec(maxWords)).toBe(maxSec);
	});
});
