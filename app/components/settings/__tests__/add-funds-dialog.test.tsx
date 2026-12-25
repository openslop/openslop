// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { SUGGESTED_TOP_UPS_USD } from "@/lib/billing/top-up";
import { clickButton, type } from "@/app/components/canvas/__tests__/_mount";
import { AddFundsDialog } from "../add-funds-dialog";

vi.mock("next/navigation", () => ({
	usePathname: () => "/projects/p1",
	useSearchParams: () => new URLSearchParams(),
}));

const CHECKOUT_URL = "https://checkout.stripe.com/c/pay/cs_1";
const [, PICKED_USD] = SUGGESTED_TOP_UPS_USD;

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

		await clickButton(`$${PICKED_USD}`);
		await clickButton(`Top up $${PICKED_USD}`);

		const [, init] = fetch.mock.calls[0] ?? [];
		expect(JSON.parse(String(init?.body))).toMatchObject({
			amountUsd: PICKED_USD,
		});
		expect(assign).toHaveBeenCalledWith(CHECKOUT_URL);
		act(() => root.unmount());
	});

	it("checks out with the coupon the user applied", async () => {
		const fetch = vi
			.spyOn(globalThis, "fetch")
			.mockResolvedValueOnce(Response.json({ discountLabel: "20% off" }))
			.mockResolvedValueOnce(Response.json({ url: CHECKOUT_URL }));
		vi.spyOn(window.location, "assign").mockImplementation(() => {});
		const root = createRoot(document.createElement("div"));
		act(() => root.render(<AddFundsDialog open onOpenChange={() => {}} />));
		const coupon = document.body.querySelector<HTMLInputElement>(
			'input[name="promotionCode"]',
		);
		if (!coupon) throw new Error("no coupon field");

		await clickButton(`$${PICKED_USD}`);
		await type(coupon, "LAUNCH20");
		await clickButton("Apply");
		await clickButton(`Top up $${PICKED_USD}`);

		const [, checkout] = fetch.mock.lastCall ?? [];
		expect(JSON.parse(String(checkout?.body))).toMatchObject({
			amountUsd: PICKED_USD,
			promotionCode: "LAUNCH20",
		});
		act(() => root.unmount());
	});

	it("charges the custom amount typed over a picked one", async () => {
		const fetch = vi
			.spyOn(globalThis, "fetch")
			.mockResolvedValue(Response.json({ url: CHECKOUT_URL }));
		vi.spyOn(window.location, "assign").mockImplementation(() => {});
		const root = createRoot(document.createElement("div"));
		act(() =>
			root.render(
				<AddFundsDialog
					open
					onOpenChange={() => {}}
					returnPath={() => "/projects/p1"}
				/>,
			),
		);
		const custom = document.body.querySelector<HTMLInputElement>(
			'input[name="amount"]',
		);
		if (!custom) throw new Error("no custom amount field");

		await clickButton(`$${PICKED_USD}`);
		await type(custom, "37");
		await clickButton("Top up $37");

		const [, checkout] = fetch.mock.lastCall ?? [];
		expect(JSON.parse(String(checkout?.body))).toMatchObject({ amountUsd: 37 });
		act(() => root.unmount());
	});
});
