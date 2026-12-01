import { describe, expect, it } from "vitest";
import { reasoningMeta } from "../reasoning";

describe("reasoningMeta", () => {
	const balanced = { cost: "medium", speed: "medium" } as const;

	it("keeps a model's own tiers at medium", () => {
		expect(reasoningMeta(balanced, "medium")).toEqual(balanced);
	});

	it("makes low cheaper and faster, and high dearer and slower", () => {
		expect(reasoningMeta(balanced, "low")).toEqual({
			cost: "low",
			speed: "high",
		});
		expect(reasoningMeta(balanced, "high")).toEqual({
			cost: "high",
			speed: "low",
		});
	});

	it("stops at the ends of the scale", () => {
		expect(reasoningMeta({ cost: "high", speed: "low" }, "high")).toEqual({
			cost: "high",
			speed: "low",
		});
	});
});
