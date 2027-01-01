import { describe, expect, it } from "vitest";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { SETUP_MEDIA, type SetupMedia } from "../media-needs";
import {
	byokModels,
	byokProvidersFor,
	defaultModel,
	defaultProvider,
	isRecommended,
} from "../model-choice";

describe("byokModels", () => {
	it("never offers the hosted provider", () => {
		for (const media of SETUP_MEDIA)
			expect(byokProvidersFor(media)).not.toContain(HOSTED_PROVIDER);
	});
});

describe("defaultProvider", () => {
	it("prefers a provider already connected", () => {
		expect(
			defaultProvider("text", { active: ["text"], connected: ["openai"] }),
		).toBe("openai");
	});

	it("shares one provider between media it can serve", () => {
		const active: SetupMedia[] = ["video", "music"];
		expect(defaultProvider("video", { active, connected: [] })).toBe(
			defaultProvider("music", { active, connected: [] }),
		);
	});

	it("breaks a tie on the provider with more models", () => {
		expect(defaultProvider("video", { active: ["video"], connected: [] })).toBe(
			"runware",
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

	it("keeps the recommended model over a provider serving more of the media in play", () => {
		const model = defaultModel("text", {
			active: [...SETUP_MEDIA],
			connected: [],
		});
		expect(isRecommended("text", model)).toBe(true);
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

	it("suggests the recommended model over the provider's first one", () => {
		const [{ provider, model }] = byokModels("text").filter((option) =>
			isRecommended("text", option),
		);

		expect(
			defaultModel("text", { active: ["text"], connected: [provider] }),
		).toEqual({ provider, model });
	});
});
