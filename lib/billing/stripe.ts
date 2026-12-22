import "server-only";
import memoize from "lodash/memoize";
import Stripe from "stripe";
import { z } from "zod";
import { requiredEnv } from "@/lib/env";
import { formatCost } from "@/lib/format";
import type { TopUpRequest } from "./top-up";

export const stripe = memoize(
	() =>
		new Stripe(requiredEnv("STRIPE_SECRET_KEY", process.env.STRIPE_SECRET_KEY)),
);

/** Stamped on every top-up's session and payment, so the webhook can tell ours from the account's other payments. */
export const TopUpMetadata = z.object({
	openslop_user_id: z.string().min(1),
	openslop_credit_usd: z.coerce.number().positive(),
});

// Stripe tax code eligible for Managed Payments: AI as a service, cloud-based, personal use.
const AI_SERVICE_PERSONAL_USE = "txcd_10105001";

const INVALID_PROMOTION_CODE =
	"That coupon code isn't valid. Check it, or leave it empty.";

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

async function findPromotionCode(code: string) {
	const { data } = await stripe().promotionCodes.list({
		code,
		active: true,
		limit: 1,
		expand: ["data.promotion.coupon"],
	});
	return data.at(0);
}

const discountLabel = ({ percent_off, amount_off }: Stripe.Coupon) =>
	amount_off === null
		? `${percent_off}% off`
		: `${formatCost(amount_off / 100)} off`;

export async function previewPromotionCode(
	code: string,
): Promise<Result<{ discountLabel: string }>> {
	const coupon = (await findPromotionCode(code))?.promotion.coupon;
	return coupon && typeof coupon !== "string"
		? { ok: true, discountLabel: discountLabel(coupon) }
		: { ok: false, error: INVALID_PROMOTION_CODE };
}

// No payment_method_types: Stripe offers Link, wallets and cards from the dashboard.
export async function createTopUpCheckoutSession(
	user: { id: string; email?: string },
	{ amountUsd, promotionCode, returnPath }: TopUpRequest,
	origin: string,
): Promise<Result<{ url: string }>> {
	const found = promotionCode && (await findPromotionCode(promotionCode));
	if (promotionCode && !found)
		return { ok: false, error: INVALID_PROMOTION_CODE };

	const metadata = {
		openslop_user_id: user.id,
		openslop_credit_usd: String(amountUsd),
	} satisfies Record<keyof z.infer<typeof TopUpMetadata>, string>;
	const returnUrl = new URL(returnPath, origin).toString();

	try {
		const session = await stripe().checkout.sessions.create({
			mode: "payment",
			integration_identifier: "openslop_top_up_mzkahbjp",
			managed_payments: { enabled: true },
			line_items: [
				{
					quantity: 1,
					price_data: {
						currency: "usd",
						unit_amount: amountUsd * 100,
						product_data: {
							name: "OpenSlop balance",
							tax_code: AI_SERVICE_PERSONAL_USE,
						},
					},
				},
			],
			discounts: found ? [{ promotion_code: found.id }] : [],
			customer_email: user.email,
			client_reference_id: user.id,
			metadata,
			payment_intent_data: { metadata },
			success_url: returnUrl,
			cancel_url: returnUrl,
		});
		return { ok: true, url: z.url().parse(session.url) };
	} catch (error) {
		// A real code can still not apply (e.g. under its minimum); Stripe flags that by param or only by code.
		if (
			error instanceof Stripe.errors.StripeInvalidRequestError &&
			(error.param?.startsWith("discounts") ||
				error.code?.startsWith("promotion_code_"))
		)
			return { ok: false, error: error.message };
		throw error;
	}
}
