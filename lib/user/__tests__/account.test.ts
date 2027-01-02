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
			onboarding: {},
		});
	});

	it("ignores a saved name and avatar that are not text", () => {
		expect(
			AccountSchema.parse({
				id: "ada",
				email: "ada@example.com",
				user_metadata: { full_name: {}, avatar_url: [] },
			}).user,
		).toEqual({
			id: "ada",
			email: "ada@example.com",
			name: "ada",
			avatarUrl: undefined,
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
