// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { AddFundsDialog } from "../add-funds-dialog";

vi.mock("next/navigation", () => ({
	usePathname: () => "/projects/p1",
	useSearchParams: () => new URLSearchParams(),
}));

const CHECKOUT_URL = "https://checkout.stripe.com/c/pay/cs_1";

const button = (name: string) =>
	Array.from(document.body.querySelectorAll("button")).find(
		(element) => element.textContent === name,
	);

describe("AddFundsDialog", () => {
	it("takes the user to checkout for the amount they picked", async () => {
		const fetch = vi
			.spyOn(globalThis, "fetch")
			.mockResolvedValue(Response.json({ url: CHECKOUT_URL }));
		const assign = vi
			.spyOn(window.location, "assign")
			.mockImplementation(() => {});
		const root = createRoot(document.createElement("div"));
		act(() => root.render(<AddFundsDialog open onOpenChange={() => {}} />));

		act(() => button("$50")?.click());
		await act(async () => button("Continue to payment")?.click());

		const [, init] = fetch.mock.calls[0] ?? [];
		expect(JSON.parse(String(init?.body))).toMatchObject({ amountUsd: 50 });
		expect(assign).toHaveBeenCalledWith(CHECKOUT_URL);
		act(() => root.unmount());
	});
});
