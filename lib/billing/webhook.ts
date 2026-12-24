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

/** A refund or dispute: the cents it returns to the card and the ledger id it lands under. */
type Reversal = { amount: number; source_id: string };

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

/** A coupon paid for part of the credit, so each reversal takes back or gives back its share of what was paid. */
async function entriesForReversals(
	paymentIntent: string | Stripe.PaymentIntent | null,
	reversals: Reversal[],
	sign: 1 | -1,
): Promise<FundsEntry[]> {
	if (!paymentIntent || reversals.length === 0) return [];
	const intent =
		typeof paymentIntent === "string"
			? await stripe().paymentIntents.retrieve(paymentIntent)
			: paymentIntent;
	const topUp = parseTopUpMetadata(intent.metadata);
	if (!topUp) return [];
	return reversals.map(({ amount, source_id }) => ({
		user_id: topUp.openslop_user_id,
		amount_usd:
			sign *
			roundToCent(
				(topUp.openslop_credit_usd * amount) / intent.amount_received,
			),
		kind: "refund",
		source_id,
	}));
}

/** Both won signals share one source_id, so the second to arrive adds nothing. */
function creditForWonDispute(dispute: Stripe.Dispute): Promise<FundsEntry[]> {
	return entriesForReversals(
		dispute.payment_intent,
		[{ amount: dispute.amount, source_id: `${dispute.id}:reinstated` }],
		1,
	);
}

async function debitsForRefundedCharge(
	charge: Stripe.Charge,
): Promise<FundsEntry[]> {
	const { data } = await stripe().refunds.list({
		charge: charge.id,
		limit: 100,
	});
	return entriesForReversals(
		charge.payment_intent,
		data
			.filter(({ status }) => status === "succeeded" || status === "pending")
			.map(({ id, amount }) => ({ amount, source_id: id })),
		-1,
	);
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
		case "charge.dispute.created": {
			const dispute = event.data.object;
			return entriesForReversals(
				dispute.payment_intent,
				[{ amount: dispute.amount, source_id: dispute.id }],
				-1,
			);
		}
		case "charge.dispute.funds_reinstated":
			return creditForWonDispute(event.data.object);
		case "charge.dispute.closed":
			return event.data.object.status === "won"
				? creditForWonDispute(event.data.object)
				: [];
		case "refund.failed": {
			const refund = event.data.object;
			// Write the debit alongside the credit so a refund that failed before
			// charge.refunded settled nets to zero in any order.
			const debits = await entriesForReversals(
				refund.payment_intent,
				[{ amount: refund.amount, source_id: refund.id }],
				-1,
			);
			return debits.flatMap((debit) => [
				debit,
				{
					...debit,
					amount_usd: debit.amount_usd === 0 ? 0 : -debit.amount_usd,
					source_id: `${debit.source_id}:failed`,
				},
			]);
		}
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
