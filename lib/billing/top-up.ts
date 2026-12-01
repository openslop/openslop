import { z } from "zod";

export const SUGGESTED_TOP_UPS_USD = [20, 50, 100] as const;
export const MIN_TOP_UP_USD = 5;
export const MAX_TOP_UP_USD = 500;

const promotionCode = z.string().trim().min(1).max(64);

const PROBE_ORIGIN = "https://openslop.invalid";

const sameSitePath = z
	.string()
	.startsWith("/")
	.refine((path) => URL.parse(path, PROBE_ORIGIN)?.origin === PROBE_ORIGIN);

export const TopUpAmountUsd = z.int().min(MIN_TOP_UP_USD).max(MAX_TOP_UP_USD);

export const PromotionCodeRequest = z.object({ promotionCode });

export const PromotionCodePreview = z.object({ discountLabel: z.string() });

export type PromotionCodePreview = z.infer<typeof PromotionCodePreview>;

export const TopUpRequest = z.object({
	amountUsd: TopUpAmountUsd,
	promotionCode: promotionCode.optional(),
	returnPath: sameSitePath,
});

export type TopUpRequest = z.infer<typeof TopUpRequest>;

export const CheckoutRedirect = z.object({ url: z.url() });

export type CheckoutRedirect = z.infer<typeof CheckoutRedirect>;
