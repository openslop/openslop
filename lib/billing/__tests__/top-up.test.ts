import { describe, expect, it } from "vitest";
import { MAX_TOP_UP_USD, MIN_TOP_UP_USD, TopUpRequest } from "../top-up";

const request = (overrides: Partial<TopUpRequest>) =>
	TopUpRequest.safeParse({ amountUsd: 50, returnPath: "/", ...overrides });

describe("TopUpRequest", () => {
	it.each([MIN_TOP_UP_USD, 20, 137, MAX_TOP_UP_USD])(
		"takes $%s",
		(amountUsd) => {
			expect(request({ amountUsd }).success).toBe(true);
		},
	);

	it.each([0, MIN_TOP_UP_USD - 1, MAX_TOP_UP_USD + 1, 12.5, -20])(
		"refuses $%s",
		(amountUsd) => {
			expect(request({ amountUsd }).success).toBe(false);
		},
	);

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
