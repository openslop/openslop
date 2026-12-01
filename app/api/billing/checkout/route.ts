import { NextResponse } from "next/server";
import { badRequest } from "@/lib/api/response";
import { createSessionRouteHandler } from "@/lib/api/route-handler";
import { createTopUpCheckout } from "@/lib/billing/stripe";
import { TopUpRequest, type CheckoutSession } from "@/lib/billing/top-up";

export const POST = createSessionRouteHandler({
	schema: TopUpRequest,
	label: "Checkout",
	handle: async ({ user, input, request }) => {
		const checkout = await createTopUpCheckout(
			user,
			input,
			request.nextUrl.origin,
		);
		return checkout.ok
			? NextResponse.json<CheckoutSession>({ url: checkout.url })
			: badRequest(checkout.error);
	},
});
