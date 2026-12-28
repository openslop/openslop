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
	it("starts every media on its recommended model", () => {
		for (const media of SETUP_MEDIA)
			expect(isRecommended(media, defaultModel(media, []))).toBe(true);
	});

	it("prefers a provider already connected, on its first model when it lacks the recommended one", () => {
		expect(defaultModel("text", ["openai"])).toEqual({
			provider: "openai",
			model: byokModels("text").find(({ provider }) => provider === "openai")
				?.model,
		});
	});

	it("picks the recommended model among connected providers", () => {
		const model = defaultModel("text", ["openai", "anthropic"]);
		expect(isRecommended("text", model)).toBe(true);
	});

	it("suggests the recommended model over the provider's first one", () => {
		const [{ provider, model }] = byokModels("text").filter((option) =>
			isRecommended("text", option),
		);

		expect(defaultModel("text", [provider])).toEqual({ provider, model });
	});
});
