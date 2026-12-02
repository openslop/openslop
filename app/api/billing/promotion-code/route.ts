import { NextResponse } from "next/server";
import { badRequest } from "@/lib/api/response";
import { createSessionRouteHandler } from "@/lib/api/route-handler";
import { previewPromotionCode } from "@/lib/billing/stripe";
import {
	PromotionCodeRequest,
	type PromotionCodePreview,
} from "@/lib/billing/top-up";

export const POST = createSessionRouteHandler({
	schema: PromotionCodeRequest,
	label: "Promotion code preview",
	handle: async ({ input }) => {
		const preview = await previewPromotionCode(input.promotionCode);
		return preview.ok
			? NextResponse.json<PromotionCodePreview>({
					discountLabel: preview.discountLabel,
				})
			: badRequest(preview.error);
	},
});
