import { describe, expect, it } from "vitest";
import {
	estimateSpeechSec,
	VIDEO_LENGTH_SPECS,
	videoLengthBudget,
} from "../video-length";

describe("VIDEO_LENGTH_SPECS", () => {
	it("budgets a length the words its runtime holds at the speaking rate", () => {
		const { minWords, maxWords, minSec, maxSec } = VIDEO_LENGTH_SPECS["10-15m"];

		expect(estimateSpeechSec(minWords)).toBe(minSec);
		expect(estimateSpeechSec(maxWords)).toBe(maxSec);
	});
});

describe("videoLengthBudget", () => {
	it("gives auto no budget, so no reader can invent one", () => {
		expect(videoLengthBudget("auto")).toBeUndefined();
	});

	it("gives every other length its spec", () => {
		expect(videoLengthBudget("1-3m")).toBe(VIDEO_LENGTH_SPECS["1-3m"]);
	});
});
