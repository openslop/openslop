import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTopUpCheckout, describeCoupon, stripe } from "../stripe";

function stubStripe() {
	vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_openslop");
	return {
		create: vi.spyOn(stripe().checkout.sessions, "create").mockResolvedValue({
			url: "https://checkout.stripe.com/c/pay/cs_1",
		} as never),
		listCodes: vi.spyOn(stripe().promotionCodes, "list"),
	};
}

let stubs: ReturnType<typeof stubStripe>;

const USER = { id: "user-1", email: "maker@example.com" };
const ORIGIN = "https://openslop.ai";

const checkout = (promotionCode?: string) =>
	createTopUpCheckout(
		USER,
		{ amountUsd: 50, promotionCode, returnPath: "/p/1?settings=models" },
		ORIGIN,
	);

describe("createTopUpCheckout", () => {
	beforeEach(() => {
		stubs = stubStripe();
	});

	it("prices the session at the requested amount and tags it with the user", async () => {
		expect(await checkout()).toEqual({
			ok: true,
			url: "https://checkout.stripe.com/c/pay/cs_1",
		});

		const metadata = {
			openslop_user_id: "user-1",
			openslop_top_up_usd: "50",
		};
		expect(stubs.create).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({
				mode: "payment",
				line_items: [
					expect.objectContaining({
						price_data: expect.objectContaining({ unit_amount: 5000 }),
					}),
				],
				customer_email: "maker@example.com",
				metadata,
				payment_intent_data: { metadata },
				success_url: `${ORIGIN}/p/1?settings=models`,
			}),
		);
	});

	it("applies a live coupon code", async () => {
		stubs.listCodes.mockResolvedValue({ data: [{ id: "promo_1" }] } as never);

		await checkout("LAUNCH20");

		expect(stubs.listCodes).toHaveBeenCalledWith(
			expect.objectContaining({ code: "LAUNCH20", active: true }),
		);
		expect(stubs.create).toHaveBeenCalledWith(
			expect.objectContaining({ discounts: [{ promotion_code: "promo_1" }] }),
		);
	});

	it("refuses an unknown coupon code without opening a session", async () => {
		stubs.listCodes.mockResolvedValue({ data: [] } as never);

		expect(await checkout("NOPE")).toEqual({
			ok: false,
			error: "That coupon code isn't valid. Check it, or leave it empty.",
		});
		expect(stubs.create).not.toHaveBeenCalled();
	});

	it("explains a coupon that exists but doesn't apply", async () => {
		stubs.listCodes.mockResolvedValue({ data: [{ id: "promo_1" }] } as never);
		stubs.create.mockRejectedValue(
			new Stripe.errors.StripeInvalidRequestError({
				message: "This promotion code is only for first-time customers.",
				param: "discounts[0][promotion_code]",
			}),
		);

		expect(await checkout("FIRST")).toEqual({
			ok: false,
			error: "This promotion code is only for first-time customers.",
		});
	});
});

describe("describeCoupon", () => {
	const promotionCode = (coupon: object) =>
		({ data: [{ id: "promo_1", promotion: { coupon } }] }) as never;

	beforeEach(() => {
		stubs = stubStripe();
	});

	it.each([
		[{ percent_off: 20, amount_off: null }, "20% off"],
		[{ percent_off: null, amount_off: 500 }, "$5.00 off"],
	])("names the discount of %o", async (coupon, label) => {
		stubs.listCodes.mockResolvedValue(promotionCode(coupon));

		expect(await describeCoupon("LAUNCH")).toEqual({ ok: true, label });
	});

	it("refuses a code with no live promotion", async () => {
		stubs.listCodes.mockResolvedValue({ data: [] } as never);

		expect(await describeCoupon("NOPE")).toMatchObject({ ok: false });
	});
});
