import { describe, expect, it } from "vitest";
import { effortFor } from "../effort";

describe("effortFor", () => {
	const levels = ["low", "medium", "high"] as const;

	it("keeps a level the model takes", () => {
		expect(effortFor(levels, "high")).toBe("high");
	});

	it("falls back to medium for a level the model doesn't take", () => {
		expect(effortFor(levels, "minimal")).toBe("medium");
	});

	it("falls back to high for a model without a medium", () => {
		expect(effortFor(["low", "high", "xhigh"], "medium")).toBe("high");
	});
});
