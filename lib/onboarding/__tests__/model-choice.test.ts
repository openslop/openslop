import { describe, expect, it } from "vitest";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { SETUP_MEDIA } from "../media-needs";
import {
	byokModels,
	byokProvidersFor,
	defaultModel,
	isRecommended,
} from "../model-choice";

describe("byokModels", () => {
	it("never offers the hosted provider", () => {
		for (const media of SETUP_MEDIA)
			expect(byokProvidersFor(media)).not.toContain(HOSTED_PROVIDER);
	});
});

describe("defaultModel", () => {
	const nothing = { active: [...SETUP_MEDIA], connected: [] };

	it("starts every media on its recommended model", () => {
		for (const media of SETUP_MEDIA)
			expect(isRecommended(media, defaultModel(media, nothing))).toBe(true);
	});

	it("prefers a provider already connected, on its first model when it lacks the recommended one", () => {
		expect(
			defaultModel("text", { active: ["text"], connected: ["openai"] }),
		).toEqual({
			provider: "openai",
			model: byokModels("text").find(({ provider }) => provider === "openai")
				?.model,
		});
	});

	it("picks the recommended model among connected providers", () => {
		const model = defaultModel("text", {
			active: ["text"],
			connected: ["openai", "anthropic"],
		});
		expect(isRecommended("text", model)).toBe(true);
	});

	it("serves the recommended model from the provider that saves a key", () => {
		expect(
			defaultModel("music", { active: ["music", "sound"], connected: [] })
				.provider,
		).toBe("elevenlabs");
	});
});
