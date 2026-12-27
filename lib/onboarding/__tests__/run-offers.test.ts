import { describe, expect, it } from "vitest";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { byokProviders } from "../run-offers";

describe("byokProviders", () => {
	it("lists only BYOK providers", () => {
		const providers = byokProviders();
		expect(providers.length).toBeGreaterThan(0);
		expect(providers).not.toContain(HOSTED_PROVIDER);
		expect(new Set(providers).size).toBe(providers.length);
	});
});
