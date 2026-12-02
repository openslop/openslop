import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	createTopUpCheckoutSession,
	previewPromotionCode,
	stripe,
} from "../stripe";

const CHECKOUT_URL = "https://checkout.stripe.com/c/pay/cs_1";
const ORIGIN = "https://openslop.ai";

function stubStripe() {
	vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_openslop");
	return {
		createSession: vi
			.spyOn(stripe().checkout.sessions, "create")
			.mockResolvedValue({ url: CHECKOUT_URL } as never),
		listPromotionCodes: vi.spyOn(stripe().promotionCodes, "list"),
	};
}

let stubs: ReturnType<typeof stubStripe>;

beforeEach(() => {
	stubs = stubStripe();
});

const promotionCodes = (...data: object[]) => ({ data }) as never;

const checkout = (promotionCode?: string) =>
	createTopUpCheckoutSession(
		{ id: "user-1", email: "maker@example.com" },
		{ amountUsd: 50, promotionCode, returnPath: "/p/1?settings=models" },
		ORIGIN,
	);

describe("createTopUpCheckoutSession", () => {
	it("prices the session at the amount and tags it with the user", async () => {
		expect(await checkout()).toEqual({ ok: true, url: CHECKOUT_URL });

		const metadata = { openslop_user_id: "user-1", openslop_credit_usd: "50" };
		expect(stubs.createSession).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({
				mode: "payment",
				managed_payments: { enabled: true },
				line_items: [
					expect.objectContaining({
						price_data: expect.objectContaining({
							unit_amount: 5000,
							product_data: expect.objectContaining({
								tax_code: expect.stringMatching(/^txcd_/),
							}),
						}),
					}),
				],
				discounts: [],
				customer_email: "maker@example.com",
				metadata,
				payment_intent_data: { metadata },
				success_url: `${ORIGIN}/p/1?settings=models`,
			}),
		);
	});

	it("applies a live promotion code", async () => {
		stubs.listPromotionCodes.mockResolvedValue(
			promotionCodes({ id: "promo_1" }),
		);

		await checkout("LAUNCH20");

		expect(stubs.listPromotionCodes).toHaveBeenCalledWith(
			expect.objectContaining({ code: "LAUNCH20", active: true }),
		);
		expect(stubs.createSession).toHaveBeenCalledWith(
			expect.objectContaining({ discounts: [{ promotion_code: "promo_1" }] }),
		);
	});

	it("refuses an unknown promotion code without opening a session", async () => {
		stubs.listPromotionCodes.mockResolvedValue(promotionCodes());

		expect(await checkout("NOPE")).toMatchObject({ ok: false });
		expect(stubs.createSession).not.toHaveBeenCalled();
	});

	it.each([
		{ param: "discounts[0][promotion_code]" },
		{ code: "promotion_code_amount_insufficient" },
	])(
		"explains a promotion code that exists but doesn't apply (%o)",
		async (flag) => {
			stubs.listPromotionCodes.mockResolvedValue(
				promotionCodes({ id: "promo_1" }),
			);
			stubs.createSession.mockRejectedValue(
				new Stripe.errors.StripeInvalidRequestError({
					message: "This promotion code doesn't apply to this purchase.",
					...flag,
				}),
			);

			expect(await checkout("WELCOME10")).toEqual({
				ok: false,
				error: "This promotion code doesn't apply to this purchase.",
			});
		},
	);

	it("still throws an unrelated invalid request", async () => {
		stubs.createSession.mockRejectedValue(
			new Stripe.errors.StripeInvalidRequestError({
				message: "Invalid currency",
				param: "line_items[0][price_data][currency]",
			}),
		);

		await expect(checkout()).rejects.toThrow("Invalid currency");
	});
});

describe("previewPromotionCode", () => {
	it.each([
		[{ percent_off: 20, amount_off: null }, "20% off"],
		[{ percent_off: null, amount_off: 500 }, "$5.00 off"],
	])("names the discount of %o", async (coupon, discountLabel) => {
		stubs.listPromotionCodes.mockResolvedValue(
			promotionCodes({ id: "promo_1", promotion: { coupon } }),
		);

		expect(await previewPromotionCode("LAUNCH")).toEqual({
			ok: true,
			discountLabel,
		});
	});

	it("refuses a code with no live promotion", async () => {
		stubs.listPromotionCodes.mockResolvedValue(promotionCodes());

		expect(await previewPromotionCode("NOPE")).toMatchObject({ ok: false });
	});
});
