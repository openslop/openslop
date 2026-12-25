import "server-only";
import Stripe from "stripe";
import { requiredEnv } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/service";
import { stripe, TopUpMetadata } from "./stripe";

type FundsEntry = {
	user_id: string;
	amount_usd: number;
	kind: "purchase" | "refund";
	/** The Stripe object behind the entry, so a replayed event adds nothing. */
	source_id: string;
};

/** A refund or dispute: the Stripe object's id and the cents it returns to the card. */
type Reversal = { id: string; amount: number };

const roundToCent = (usd: number) => Math.round(usd * 100) / 100;

const parseTopUpMetadata = (metadata: Stripe.Metadata | null) =>
	TopUpMetadata.safeParse(metadata).data;

function creditForCheckoutSession(
	session: Stripe.Checkout.Session,
): FundsEntry[] {
	const topUp = parseTopUpMetadata(session.metadata);
	if (!topUp || session.payment_status === "unpaid") return [];
	return [
		{
			user_id: topUp.openslop_user_id,
			amount_usd: topUp.openslop_credit_usd,
			kind: "purchase",
			source_id: session.id,
		},
	];
}

/** A coupon paid for part of the credit, so each reversal takes back its share of what was paid. */
async function debitsForReversals(
	paymentIntent: string | Stripe.PaymentIntent | null,
	reversals: Reversal[],
): Promise<FundsEntry[]> {
	if (!paymentIntent || reversals.length === 0) return [];
	const intent =
		typeof paymentIntent === "string"
			? await stripe().paymentIntents.retrieve(paymentIntent)
			: paymentIntent;
	const topUp = parseTopUpMetadata(intent.metadata);
	if (!topUp) return [];
	return reversals.map(({ id, amount }) => ({
		user_id: topUp.openslop_user_id,
		amount_usd: -roundToCent(
			(topUp.openslop_credit_usd * amount) / intent.amount_received,
		),
		kind: "refund",
		source_id: id,
	}));
}

async function debitsForRefundedCharge(
	charge: Stripe.Charge,
): Promise<FundsEntry[]> {
	const { data } = await stripe().refunds.list({
		charge: charge.id,
		limit: 100,
	});
	return debitsForReversals(
		charge.payment_intent,
		data.filter(({ status }) => status === "succeeded" || status === "pending"),
	);
}

/** A bank's question about a payment, which takes no money unless it escalates. */
const isInquiry = ({ status }: Stripe.Dispute) => status.startsWith("warning_");

/** Repeats the debit, so the pair nets to zero even when Stripe delivers the reversal late. */
async function restoreReversal(
	reversal: Stripe.Dispute | Stripe.Refund,
): Promise<FundsEntry[]> {
	const debits = await debitsForReversals(reversal.payment_intent, [reversal]);
	return debits.flatMap((debit) => [
		debit,
		{
			...debit,
			amount_usd: -debit.amount_usd,
			source_id: `${debit.source_id}:restored`,
		},
	]);
}

export async function fundsEntriesFor(
	event: Stripe.Event,
): Promise<FundsEntry[]> {
	switch (event.type) {
		case "checkout.session.completed":
		case "checkout.session.async_payment_succeeded":
			return creditForCheckoutSession(event.data.object);
		case "charge.refunded":
			return debitsForRefundedCharge(event.data.object);
		case "charge.dispute.created":
		case "charge.dispute.funds_withdrawn":
			if (isInquiry(event.data.object)) return [];
			return debitsForReversals(event.data.object.payment_intent, [
				event.data.object,
			]);
		case "charge.dispute.funds_reinstated":
		case "refund.failed":
			return restoreReversal(event.data.object);
		default:
			return [];
	}
}

export async function recordFundsEntries(entries: FundsEntry[]): Promise<void> {
	if (entries.length === 0) return;
	const { error } = await createServiceClient()
		.from("funds")
		.upsert(entries, { onConflict: "source_id", ignoreDuplicates: true });
	if (error) throw new Error(`Failed to record funds: ${error.message}`);
}

/** Null when the request didn't come from Stripe. */
export function constructWebhookEvent(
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
