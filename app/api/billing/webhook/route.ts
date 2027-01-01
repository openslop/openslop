import { NextResponse, type NextRequest } from "next/server";
import { badRequest } from "@/lib/api/response";
import { withErrorEnvelope } from "@/lib/api/with-error-envelope";
import {
	constructWebhookEvent,
	fundsEntriesFor,
	recordFundsEntries,
} from "@/lib/billing/webhook";

/** Any unexpected failure answers 500, so Stripe retries the event. */
export const POST = (request: NextRequest) =>
	withErrorEnvelope("Stripe webhook", async () => {
		const event = constructWebhookEvent(
			await request.text(),
			request.headers.get("stripe-signature"),
		);
		if (!event) return badRequest("Invalid Stripe signature");
		await recordFundsEntries(await fundsEntriesFor(event));
		return NextResponse.json({ received: true });
	});
