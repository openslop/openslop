// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SUGGESTED_TOP_UPS_USD } from "@/lib/billing/top-up";
import { clickButton, type } from "@/app/components/canvas/__tests__/_mount";
import { AddFundsDialog } from "../add-funds-dialog";

const CHECKOUT_URL = "https://checkout.stripe.com/c/pay/cs_1";
const [, PICKED_USD] = SUGGESTED_TOP_UPS_USD;

let root: Root;

beforeEach(() => {
	vi.spyOn(window.location, "assign").mockImplementation(() => {});
	root = createRoot(document.createElement("div"));
	act(() =>
		root.render(
			<AddFundsDialog
				open
				onOpenChange={() => {}}
				returnPath={() => "/projects/p1"}
			/>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

describe("AddFundsDialog", () => {
	it("takes the user to checkout for the amount they picked", async () => {
		const fetch = vi
			.spyOn(globalThis, "fetch")
			.mockResolvedValue(Response.json({ url: CHECKOUT_URL }));

		await clickButton(`$${PICKED_USD}`);
		await clickButton(`Top up $${PICKED_USD}`);

		const [, init] = fetch.mock.calls[0] ?? [];
		expect(JSON.parse(String(init?.body))).toEqual({
			amountUsd: PICKED_USD,
			returnPath: "/projects/p1",
		});
		expect(window.location.assign).toHaveBeenCalledWith(CHECKOUT_URL);
	});

	it("shows the discount of the coupon the user applied and checks out with it", async () => {
		const fetch = vi
			.spyOn(globalThis, "fetch")
			.mockResolvedValueOnce(Response.json({ discountLabel: "20% off" }))
			.mockResolvedValueOnce(Response.json({ url: CHECKOUT_URL }));
		const coupon = document.body.querySelector<HTMLInputElement>(
			'input[name="promotionCode"]',
		);
		if (!coupon) throw new Error("no coupon field");

		await clickButton(`$${PICKED_USD}`);
		await type(coupon, "LAUNCH20");
		await clickButton("Apply");
		expect(document.body.querySelector('[role="status"]')?.textContent).toBe(
			"20% off",
		);
		await clickButton(`Top up $${PICKED_USD}`);

		const [, checkout] = fetch.mock.lastCall ?? [];
		expect(JSON.parse(String(checkout?.body))).toMatchObject({
			amountUsd: PICKED_USD,
			promotionCode: "LAUNCH20",
		});
	});

	it("charges the custom amount typed over a picked one", async () => {
		const fetch = vi
			.spyOn(globalThis, "fetch")
			.mockResolvedValue(Response.json({ url: CHECKOUT_URL }));
		const custom = document.body.querySelector<HTMLInputElement>(
			'input[name="amount"]',
		);
		if (!custom) throw new Error("no custom amount field");

		await clickButton(`$${PICKED_USD}`);
		await type(custom, "37");
		await clickButton("Top up $37");

		const [, checkout] = fetch.mock.lastCall ?? [];
		expect(JSON.parse(String(checkout?.body))).toMatchObject({ amountUsd: 37 });
	});

	it("says why checkout refused the coupon", async () => {
		vi.spyOn(globalThis, "fetch").mockResolvedValue(
			Response.json({ error: "This code has expired" }, { status: 400 }),
		);
		const coupon = document.body.querySelector<HTMLInputElement>(
			'input[name="promotionCode"]',
		);
		if (!coupon) throw new Error("no coupon field");

		await clickButton(`$${PICKED_USD}`);
		await type(coupon, "LAUNCH20");
		await clickButton(`Top up $${PICKED_USD}`);

		expect(document.body.querySelector('[role="alert"]')?.textContent).toBe(
			"This code has expired",
		);
	});
});
