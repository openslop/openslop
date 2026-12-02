import { describe, expect, it } from "vitest";
import { thinkingVariants } from "../reasoning";

describe("thinkingVariants", () => {
	const variants = thinkingVariants({
		Balanced: {
			id: "balanced-1",
			cost: "medium",
			speed: "medium",
			reasoning: ["minimal", "low", "medium", "high", "xhigh"],
		},
	});

	it("makes one model per level, named for it, on the same vendor id", () => {
		expect(Object.keys(variants)).toEqual([
			"Balanced (Minimal)",
			"Balanced (Low)",
			"Balanced (Medium)",
			"Balanced (High)",
			"Balanced (Extra high)",
		]);
		expect(variants["Balanced (High)"]).toMatchObject({
			id: "balanced-1",
			reasoning: "high",
		});
	});

	it("keeps the model's own tiers at medium, and moves them a step a level", () => {
		const tiers = Object.values(variants).map(({ cost, speed }) => ({
			cost,
			speed,
		}));
		expect(tiers).toEqual([
			{ cost: "low", speed: "high" },
			{ cost: "low", speed: "high" },
			{ cost: "medium", speed: "medium" },
			{ cost: "high", speed: "low" },
			{ cost: "high", speed: "low" },
		]);
	});
});
