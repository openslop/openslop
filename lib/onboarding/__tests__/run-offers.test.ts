import { describe, expect, it } from "vitest";
import { openslopMakers, ownKeyProviders } from "../run-offers";

describe("ownKeyProviders", () => {
	it("lists only providers you bring a key for", () => {
		const providers = ownKeyProviders();
		expect(providers.length).toBeGreaterThan(0);
		expect(providers).not.toContain("openslop");
		expect(new Set(providers).size).toBe(providers.length);
	});
});

describe("openslopMakers", () => {
	it("names each maker of a hosted model once", () => {
		const brands = openslopMakers().map(({ brand }) => brand);
		expect(new Set(brands).size).toBe(brands.length);
		expect(brands).toContain("claude");
	});
});
