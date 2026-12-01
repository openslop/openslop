import { NextResponse } from "next/server";
import { badRequest } from "@/lib/api/response";
import { createSessionRouteHandler } from "@/lib/api/route-handler";
import { describeCoupon } from "@/lib/billing/stripe";
import { CouponRequest, type AppliedCoupon } from "@/lib/billing/top-up";

export const POST = createSessionRouteHandler({
	schema: CouponRequest,
	label: "Coupon check",
	handle: async ({ input }) => {
		const coupon = await describeCoupon(input.code);
		return coupon.ok
			? NextResponse.json<AppliedCoupon>({ label: coupon.label })
			: badRequest(coupon.error);
	},
});
