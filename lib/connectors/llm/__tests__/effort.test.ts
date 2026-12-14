import { describe, expect, it } from "vitest";
import { effortFor } from "../effort";

describe("effortFor", () => {
	const efforts = ["low", "medium", "high"] as const;

	it("keeps an effort the model takes", () => {
		expect(effortFor(efforts, "high")).toBe("high");
	});

	it("falls back to medium for an effort the model doesn't take", () => {
		expect(effortFor(efforts, "minimal")).toBe("medium");
	});
});
