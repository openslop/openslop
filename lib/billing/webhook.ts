import Stripe from "stripe";
import { requiredEnv } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/service";
import { stripe, TopUpMetadata } from "./stripe";

type FundsRow = {
	user_id: string;
	amount_usd: number;
	kind: "purchase" | "refund";
	/** The Stripe object behind the row, so a replayed event adds nothing. */
	source_id: string;
};

const roundToCent = (usd: number) => Math.round(usd * 100) / 100;

const topUpOf = (metadata: Stripe.Metadata | null) =>
	TopUpMetadata.safeParse(metadata).data ?? null;

function purchase(session: Stripe.Checkout.Session): FundsRow[] {
	const topUp = topUpOf(session.metadata);
	if (!topUp || session.payment_status === "unpaid") return [];
	return [
		{
			user_id: topUp.openslop_user_id,
			amount_usd: topUp.openslop_top_up_usd,
			kind: "purchase",
			source_id: session.id,
		},
	];
}

/** A coupon paid for part of the top-up, so each take-back is a share of what was paid. */
async function clawback(
	paymentIntent: string | Stripe.PaymentIntent | null,
	takeBacks: { id: string; cents: number }[],
): Promise<FundsRow[]> {
	if (!paymentIntent || takeBacks.length === 0) return [];
	const intent =
		typeof paymentIntent === "string"
			? await stripe().paymentIntents.retrieve(paymentIntent)
			: paymentIntent;
	const topUp = topUpOf(intent.metadata);
	if (!topUp) return [];
	return takeBacks.map(({ id, cents }) => ({
		user_id: topUp.openslop_user_id,
		amount_usd: -roundToCent(
			(topUp.openslop_top_up_usd * cents) / intent.amount_received,
		),
		kind: "refund",
		source_id: id,
	}));
}

async function refunds(charge: Stripe.Charge): Promise<FundsRow[]> {
	const { data } = await stripe().refunds.list({
		charge: charge.id,
		limit: 100,
	});
	const kept = data.filter(
		({ status }) => status === "succeeded" || status === "pending",
	);
	return clawback(
		charge.payment_intent,
		kept.map(({ id, amount }) => ({ id, cents: amount })),
	);
}

export async function fundsFromEvent(event: Stripe.Event): Promise<FundsRow[]> {
	switch (event.type) {
		case "checkout.session.completed":
		case "checkout.session.async_payment_succeeded":
			return purchase(event.data.object);
		case "charge.refunded":
			return refunds(event.data.object);
		case "charge.dispute.created": {
			const { id, amount, payment_intent } = event.data.object;
			return clawback(payment_intent, [{ id, cents: amount }]);
		}
		default:
			return [];
	}
}

export async function recordFunds(rows: FundsRow[]): Promise<void> {
	if (rows.length === 0) return;
	const { error } = await createServiceClient()
		.from("funds")
		.upsert(rows, { onConflict: "source_id", ignoreDuplicates: true });
	if (error) throw new Error(`Failed to record funds: ${error.message}`);
}

export function verifiedEvent(
	payload: string,
	signature: string | null,
): Stripe.Event | null {
	if (!signature) return null;
	try {
		return stripe().webhooks.constructEvent(
			payload,
			signature,
			requiredEnv("STRIPE_WEBHOOK_SECRET", process.env.STRIPE_WEBHOOK_SECRET),
		);
	} catch (error) {
		if (error instanceof Stripe.errors.StripeSignatureVerificationError)
			return null;
		throw error;
	}
}
