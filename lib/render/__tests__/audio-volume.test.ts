import { describe, expect, it } from "vitest";
import { audioVolume, fadeRamp } from "../audio-volume";

describe("fadeRamp", () => {
	it("collapses to a triangle when duration only fits a single-frame fade", () => {
		expect(fadeRamp(2, 10)).toEqual({ input: [0, 1, 2], output: [0, 1, 0] });
	});
});

describe("audioVolume", () => {
	it("returns the scalar multiplier when no fade is needed", () => {
		expect(audioVolume(0.5, 100, 0)).toBe(0.5);
		expect(audioVolume(1, 1, 10)).toBe(1);
		expect(audioVolume(0.3, 0, 10)).toBe(0.3);
	});

	it("applies fade-in and fade-out around the multiplier", () => {
		const multiplier = 0.8;
		const volume = audioVolume(multiplier, 100, 10);
		if (typeof volume !== "function") throw new Error("Expected function");
		expect(volume(0)).toBeCloseTo(0);
		expect(volume(10)).toBeCloseTo(multiplier);
		expect(volume(50)).toBeCloseTo(multiplier);
		expect(volume(90)).toBeCloseTo(multiplier);
		expect(volume(100)).toBeCloseTo(0);
		expect(volume(5)).toBeCloseTo(multiplier * 0.5);
		expect(volume(95)).toBeCloseTo(multiplier * 0.5);
	});

	it("clamps outside the ramp range", () => {
		const volume = audioVolume(1, 100, 10);
		if (typeof volume !== "function") throw new Error("Expected function");
		expect(volume(-50)).toBeCloseTo(0);
		expect(volume(1000)).toBeCloseTo(0);
	});
});
