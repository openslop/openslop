import { z } from "zod";

export const SUGGESTED_TOP_UPS_USD = [20, 50, 100] as const;
export const MIN_TOP_UP_USD = 5;
export const MAX_TOP_UP_USD = 500;

const promotionCode = z.string().trim().min(1).max(64);

export const CouponRequest = z.object({ code: promotionCode });

export const AppliedCoupon = z.object({ label: z.string() });

export type AppliedCoupon = z.infer<typeof AppliedCoupon>;

export const TopUpRequest = z.object({
	amountUsd: z.int().min(MIN_TOP_UP_USD).max(MAX_TOP_UP_USD),
	promotionCode: promotionCode.optional(),
	/** Where Stripe sends the user back to, always on this site. */
	returnPath: z.string().regex(/^\/(?!\/)/),
});

export type TopUpRequest = z.infer<typeof TopUpRequest>;

export const CheckoutSession = z.object({ url: z.url() });

export type CheckoutSession = z.infer<typeof CheckoutSession>;
