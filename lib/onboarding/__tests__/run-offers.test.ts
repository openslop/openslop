import { describe, expect, it } from "vitest";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { byokProviders, hostedMakers } from "../run-offers";

describe("byokProviders", () => {
	it("lists only BYOK providers", () => {
		const providers = byokProviders();
		expect(providers.length).toBeGreaterThan(0);
		expect(providers).not.toContain(HOSTED_PROVIDER);
		expect(new Set(providers).size).toBe(providers.length);
	});
});

describe("hostedMakers", () => {
	it("names each maker of a hosted model once", () => {
		const brands = hostedMakers().map(({ brand }) => brand);
		expect(new Set(brands).size).toBe(brands.length);
		expect(brands).toContain("claude");
	});
});
