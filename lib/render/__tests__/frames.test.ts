import { describe, expect, it } from "vitest";
import { frameSpan, toFrames } from "../frames";

describe("toFrames", () => {
	it("rounds to the nearest whole frame, the way Remotion does", () => {
		expect(toFrames(0.4, 24)).toBe(10);
		expect(toFrames(0.4, 25)).toBe(10);
		expect(toFrames(0.4, 30)).toBe(12);
	});
});

describe("frameSpan", () => {
	it("ends a span on the frame the next one from its end starts on", () => {
		const halfFrameOff = 10.5 / 24;
		expect(frameSpan(halfFrameOff, halfFrameOff, 24)).toEqual({
			from: 11,
			durationInFrames: 10,
		});
		expect(frameSpan(2 * halfFrameOff, halfFrameOff, 24).from).toBe(21);
	});
});
