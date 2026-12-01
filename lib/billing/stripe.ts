import memoize from "lodash/memoize";
import Stripe from "stripe";
import { z } from "zod";
import { requiredEnv } from "@/lib/env";
import type { TopUpRequest } from "./top-up";

export const stripe = memoize(
	() =>
		new Stripe(requiredEnv("STRIPE_SECRET_KEY", process.env.STRIPE_SECRET_KEY)),
);

/** Stamped on every top-up's session and payment, so the webhook can tell ours from the account's other payments. */
export const TopUpMetadata = z.object({
	openslop_user_id: z.string().min(1),
	openslop_top_up_usd: z.coerce.number().positive(),
});

async function promotionCodeId(code: string): Promise<string | undefined> {
	const { data } = await stripe().promotionCodes.list({
		code,
		active: true,
		limit: 1,
	});
	return data[0]?.id;
}

type Checkout = { ok: true; url: string } | { ok: false; error: string };

// No payment_method_types: Stripe offers Link, wallets and cards from the dashboard.
export async function createTopUpCheckout(
	user: { id: string; email?: string },
	{ amountUsd, promotionCode, returnPath }: TopUpRequest,
	origin: string,
): Promise<Checkout> {
	const promotion = promotionCode && (await promotionCodeId(promotionCode));
	if (promotionCode && !promotion)
		return {
			ok: false,
			error: "That coupon code isn't valid. Check it, or leave it empty.",
		};

	const metadata: Record<keyof z.infer<typeof TopUpMetadata>, string> = {
		openslop_user_id: user.id,
		openslop_top_up_usd: String(amountUsd),
	};
	const returnUrl = new URL(returnPath, origin).toString();

	try {
		const session = await stripe().checkout.sessions.create({
			mode: "payment",
			line_items: [
				{
					quantity: 1,
					price_data: {
						currency: "usd",
						unit_amount: amountUsd * 100,
						product_data: { name: "OpenSlop balance" },
					},
				},
			],
			discounts: promotion ? [{ promotion_code: promotion }] : undefined,
			customer_email: user.email,
			client_reference_id: user.id,
			metadata,
			payment_intent_data: { metadata },
			success_url: returnUrl,
			cancel_url: returnUrl,
		});
		return { ok: true, url: z.url().parse(session.url) };
	} catch (error) {
		// A real code can still not apply, like a first-order-only code on a second top-up.
		if (
			error instanceof Stripe.errors.StripeInvalidRequestError &&
			error.param?.startsWith("discounts")
		)
			return { ok: false, error: error.message };
		throw error;
	}
}
