import { describe, expect, it } from "vitest";
import { TopUpRequest } from "../top-up";

const request = (overrides: Partial<TopUpRequest>) =>
	TopUpRequest.safeParse({ amountUsd: 50, returnPath: "/", ...overrides });

describe("TopUpRequest", () => {
	it.each([5, 20, 137, 500])("takes $%s", (amountUsd) => {
		expect(request({ amountUsd }).success).toBe(true);
	});

	it.each([0, 4, 501, 12.5, -20])("refuses $%s", (amountUsd) => {
		expect(request({ amountUsd }).success).toBe(false);
	});

	it.each([
		"//evil.example",
		"/\\evil.example",
		"/\t/evil.example",
		"https://evil.example",
		"evil",
	])("refuses to send the user back to %s", (returnPath) => {
		expect(request({ returnPath }).success).toBe(false);
	});
});
