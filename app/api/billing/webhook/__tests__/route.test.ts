import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { stripe } from "@/lib/billing/stripe";
import { POST } from "../route";

const upsert = vi.fn();
vi.mock("@/lib/supabase/service", () => ({
	createServiceClient: () => ({ from: () => ({ upsert }) }),
}));

const SECRET = "whsec_openslop";

const paidTopUp = JSON.stringify({
	id: "evt_1",
	object: "event",
	type: "checkout.session.completed",
	data: {
		object: {
			id: "cs_1",
			object: "checkout.session",
			payment_status: "paid",
			metadata: { openslop_user_id: "user-1", openslop_credit_usd: "50" },
		},
	},
});

const deliverPaidTopUp = () => {
	vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_openslop");
	vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
	return POST(
		new NextRequest("http://localhost:3000/api/billing/webhook", {
			method: "POST",
			body: paidTopUp,
			headers: {
				"stripe-signature": stripe().webhooks.generateTestHeaderString({
					payload: paidTopUp,
					secret: SECRET,
				}),
			},
		}),
	);
};

describe("POST /api/billing/webhook", () => {
	it("credits the top-up a signed Stripe event reports", async () => {
		upsert.mockResolvedValue({ error: null });

		const res = await deliverPaidTopUp();

		expect(res.status).toBe(200);
		expect(upsert.mock.lastCall?.[0]).toEqual([
			{
				user_id: "user-1",
				amount_usd: 50,
				kind: "purchase",
				source_id: "cs_1",
			},
		]);
	});

	it("answers 500 when the credit doesn't land, so Stripe sends it again", async () => {
		upsert.mockResolvedValue({ error: { message: "db down" } });

		expect((await deliverPaidTopUp()).status).toBe(500);
	});
});
