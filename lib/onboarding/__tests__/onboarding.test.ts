import { describe, expect, it } from "vitest";
import { needsOnboarding, OnboardingSchema } from "../onboarding";

describe("needsOnboarding", () => {
	it("shows for a new account with nothing made yet", () => {
		expect(needsOnboarding({}, 0)).toBe(true);
	});

	it("never shows once finished or skipped", () => {
		expect(
			needsOnboarding({ completedAt: "2026-12-05T10:00:00.000Z" }, 0),
		).toBe(false);
	});

	it("never shows for an account that already has projects", () => {
		expect(needsOnboarding({}, 3)).toBe(false);
	});
});

describe("OnboardingSchema", () => {
	it("refuses a team size it does not offer", () => {
		expect(
			OnboardingSchema.safeParse({ studio: { teamSize: "1000+" } }).success,
		).toBe(false);
	});

	it("refuses a completion time that is not a timestamp", () => {
		expect(
			OnboardingSchema.safeParse({ completedAt: "yesterday" }).success,
		).toBe(false);
	});
});
