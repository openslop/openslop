import { describe, expect, it } from "vitest";
import { SETUP_MEDIA } from "../media-needs";
import {
	byokModels,
	byokProviders,
	defaultModel,
	defaultProvider,
	isRecommended,
} from "../model-choice";

describe("byokModels", () => {
	it("never offers the hosted provider", () => {
		for (const media of SETUP_MEDIA)
			expect(byokProviders(media)).not.toContain("openslop");
	});

	it("offers at least one model for every media", () => {
		for (const media of SETUP_MEDIA)
			expect(byokModels(media).length, media).toBeGreaterThan(0);
	});
});

describe("defaultProvider", () => {
	it("prefers a provider already connected", () => {
		expect(
			defaultProvider("text", { active: ["text"], connected: ["openai"] }),
		).toBe("openai");
	});

	it("prefers a provider that also serves the other media in play", () => {
		// Runware serves both images and video, so one key covers both.
		expect(
			defaultProvider("videos", {
				active: ["images", "videos"],
				connected: [],
			}),
		).toBe("runware");
	});

	it("breaks a tie on the provider with more models", () => {
		expect(defaultProvider("text", { active: ["text"], connected: [] })).toBe(
			"anthropic",
		);
	});
});

describe("defaultModel", () => {
	it("picks the recommended model when the provider serves it", () => {
		const model = defaultModel("music", {
			active: ["music"],
			connected: ["elevenlabs"],
		});
		expect(model.provider).toBe("elevenlabs");
		expect(isRecommended("music", model)).toBe(true);
	});

	it("falls back to the provider's first model", () => {
		const model = defaultModel("text", {
			active: ["text"],
			connected: ["openai"],
		});
		expect(model).toEqual({
			provider: "openai",
			model: byokModels("text").find(({ provider }) => provider === "openai")
				?.model,
		});
	});
});
