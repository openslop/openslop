import { describe, expect, it } from "vitest";
import { fadeRamp } from "../fade-ramp";

describe("fadeRamp", () => {
	it("returns a trapezoid when duration comfortably exceeds fade", () => {
		expect(fadeRamp(100, 10)).toEqual({
			input: [0, 10, 90, 100],
			output: [0, 1, 1, 0],
		});
	});

	it("collapses to a triangle when duration only fits a single-frame fade", () => {
		expect(fadeRamp(2, 10)).toEqual({ input: [0, 1, 2], output: [0, 1, 0] });
	});

	it("returns null when duration is 1 frame or less", () => {
		expect(fadeRamp(1, 5)).toBeNull();
		expect(fadeRamp(0, 5)).toBeNull();
	});

	it("returns null when fadeFrames is zero or negative", () => {
		expect(fadeRamp(100, 0)).toBeNull();
		expect(fadeRamp(100, -5)).toBeNull();
	});
});
