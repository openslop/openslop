import { describe, expect, it } from "vitest";
import { AccountSchema } from "../account";

describe("AccountSchema", () => {
	it("reads the name and avatar a Google sign-in carries", () => {
		expect(
			AccountSchema.parse({
				id: "ada",
				email: "ada@example.com",
				user_metadata: {
					full_name: "Ada Lovelace",
					avatar_url: "https://lh3.example.com/ada.png",
					models: { text: { provider: "anthropic", model: "claude" } },
				},
			}),
		).toEqual({
			user: {
				id: "ada",
				email: "ada@example.com",
				name: "Ada Lovelace",
				avatarUrl: "https://lh3.example.com/ada.png",
			},
			models: { text: { provider: "anthropic", model: "claude" } },
			concurrencyLimits: {},
			onboarding: {},
		});
	});

	it("names an email-link sign-in by its mailbox and leaves the avatar unset", () => {
		expect(
			AccountSchema.parse({
				id: "ada",
				email: "ada@example.com",
				user_metadata: { email_verified: true },
			}),
		).toEqual({
			user: {
				id: "ada",
				email: "ada@example.com",
				name: "ada",
				avatarUrl: undefined,
			},
			models: {},
			concurrencyLimits: {},
			onboarding: {},
		});
	});

	it("ignores saved models that are not a model map", () => {
		expect(
			AccountSchema.parse({
				id: "ada",
				email: "ada@example.com",
				user_metadata: { models: "stale" },
			}).models,
		).toEqual({});
	});

	it("reads the concurrency limits the user changed", () => {
		expect(
			AccountSchema.parse({
				id: "ada",
				email: "ada@example.com",
				user_metadata: { concurrencyLimits: { video: 6, speech: 2 } },
			}).concurrencyLimits,
		).toEqual({ video: 6, speech: 2 });
	});

	it.each([
		["not a map", "fast"],
		["below the range", { video: 0 }],
		["above the range", { video: 11 }],
		["not a whole number", { video: 2.5 }],
		["for a type the queue doesn't run", { text: 2 }],
	])("falls back to the default limits when they're %s", (_, stored) => {
		expect(
			AccountSchema.parse({
				id: "ada",
				email: "ada@example.com",
				user_metadata: { concurrencyLimits: stored },
			}).concurrencyLimits,
		).toEqual({});
	});

	it("reads where getting set up left off", () => {
		expect(
			AccountSchema.parse({
				id: "ada",
				email: "ada@example.com",
				user_metadata: {
					onboarding: {
						completedAt: "2026-12-05T10:00:00.000Z",
						formatTypes: ["anime"],
						kind: "team",
						studio: { teamSize: "11–50", foundUsOn: ["GitHub"] },
					},
				},
			}).onboarding,
		).toEqual({
			completedAt: "2026-12-05T10:00:00.000Z",
			formatTypes: ["anime"],
			kind: "team",
			studio: { teamSize: "11–50", foundUsOn: ["GitHub"] },
		});
	});

	it("ignores saved onboarding that is not the expected shape", () => {
		expect(
			AccountSchema.parse({
				id: "ada",
				email: "ada@example.com",
				user_metadata: { onboarding: { kind: "agency" } },
			}).onboarding,
		).toEqual({});
	});
});
