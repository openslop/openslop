import { describe, expect, it } from "vitest";
import { reasoningFor } from "../reasoning";

describe("reasoningFor", () => {
	const levels = ["low", "medium", "high"] as const;

	it("keeps a level the model takes", () => {
		expect(reasoningFor(levels, "high")).toBe("high");
	});

	it("falls back to medium for a level the model doesn't take", () => {
		expect(reasoningFor(levels, "minimal")).toBe("medium");
	});

	it("is medium when none was picked", () => {
		expect(reasoningFor(levels, undefined)).toBe("medium");
	});
});
