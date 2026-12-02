import { NextResponse } from "next/server";
import { badRequest } from "@/lib/api/response";
import { createSessionRouteHandler } from "@/lib/api/route-handler";
import { createTopUpCheckoutSession } from "@/lib/billing/stripe";
import { TopUpRequest, type CheckoutRedirect } from "@/lib/billing/top-up";

export const POST = createSessionRouteHandler({
	schema: TopUpRequest,
	label: "Checkout",
	handle: async ({ user, input, request }) => {
		const session = await createTopUpCheckoutSession(
			user,
			input,
			request.nextUrl.origin,
		);
		return session.ok
			? NextResponse.json<CheckoutRedirect>({ url: session.url })
			: badRequest(session.error);
	},
});
