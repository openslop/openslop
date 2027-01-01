import { describe, expect, it } from "vitest";
import { gainToPosition, positionToGain } from "../gain-taper";

describe("gainToPosition", () => {
	it("round-trips positionToGain", () => {
		for (const position of [0, 0.05, 0.1, 0.37, 0.5, 0.9, 1]) {
			expect(gainToPosition(positionToGain(position))).toBeCloseTo(position);
		}
	});

	it("pins gains quieter than the bottom step to 0 and above unity to 1", () => {
		expect(gainToPosition(1e-6)).toBe(0);
		expect(gainToPosition(2)).toBe(1);
	});
});
