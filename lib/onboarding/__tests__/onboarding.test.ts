import { describe, expect, it } from "vitest";
import { needsOnboarding } from "../onboarding";

describe("needsOnboarding", () => {
	it("shows until finished or skipped", () => {
		expect(needsOnboarding({})).toBe(true);
	});

	it("never shows once finished or skipped", () => {
		expect(needsOnboarding({ completedAt: "2026-12-05T10:00:00.000Z" })).toBe(
			false,
		);
	});
});
