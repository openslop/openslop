import { NextResponse, type NextRequest } from "next/server";
import { badRequest } from "@/lib/api/response";
import { withErrorEnvelope } from "@/lib/api/with-auth";
import {
	fundsFromEvent,
	recordFunds,
	verifiedEvent,
} from "@/lib/billing/webhook";

/** Answers 500 on any failure, so Stripe retries the event. */
export const POST = (request: NextRequest) =>
	withErrorEnvelope("Stripe webhook", async () => {
		const event = verifiedEvent(
			await request.text(),
			request.headers.get("stripe-signature"),
		);
		if (!event) return badRequest("Invalid Stripe signature");
		await recordFunds(await fundsFromEvent(event));
		return NextResponse.json({ received: true });
	});
