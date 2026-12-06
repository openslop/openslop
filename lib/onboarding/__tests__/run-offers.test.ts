import { describe, expect, it } from "vitest";
import { listModels } from "@/lib/connectors/models";
import { openslopOffer, ownKeysOffer } from "../run-offers";

describe("ownKeysOffer", () => {
	it("counts the models your own keys run, once each", () => {
		const { modelCount, providers } = ownKeysOffer();
		expect(modelCount).toBeGreaterThan(openslopOffer().modelCount);
		expect(providers).not.toContain("openslop");
	});
});

describe("openslopOffer", () => {
	it("counts only hosted models", () => {
		const hostedText = listModels("llm").filter(
			({ provider }) => provider === "openslop",
		).length;
		expect(openslopOffer().modelCount).toBeGreaterThanOrEqual(hostedText);
	});

	it("names each maker once", () => {
		const brands = openslopOffer().makers.map(({ brand }) => brand);
		expect(new Set(brands).size).toBe(brands.length);
		expect(brands).toContain("claude");
	});
});
