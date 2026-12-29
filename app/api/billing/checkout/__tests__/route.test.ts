import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { stripe } from "@/lib/billing/stripe";
import { POST } from "../route";

vi.mock("@/lib/api/auth", () => ({
	getUser: async () => ({ id: "user-1", email: "ada@example.com" }),
}));

const checkout = (promotionCode?: string) =>
	POST(
		new NextRequest("https://openslop.ai/api/billing/checkout", {
			method: "POST",
			body: JSON.stringify({
				amountUsd: 50,
				promotionCode,
				returnPath: "/projects/p1",
			}),
		}),
	);

beforeEach(() => {
	vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_openslop");
});

describe("POST /api/billing/checkout", () => {
	it("opens a checkout that credits the signed-in user and returns them to their page", async () => {
		const createSession = vi
			.spyOn(stripe().checkout.sessions, "create")
			.mockResolvedValue({ url: "https://checkout.stripe.com/cs_1" } as never);

		const res = await checkout();

		expect(await res.json()).toEqual({
			url: "https://checkout.stripe.com/cs_1",
		});
		expect(createSession.mock.lastCall?.[0]).toMatchObject({
			metadata: { openslop_user_id: "user-1", openslop_credit_usd: "50" },
			success_url: "https://openslop.ai/projects/p1",
			cancel_url: "https://openslop.ai/projects/p1",
		});
	});

	it("tells the user a coupon code is no good instead of charging full price", async () => {
		vi.spyOn(stripe().promotionCodes, "list").mockResolvedValue({
			data: [],
		} as never);

		const res = await checkout("NOPE");

		expect(res.status).toBe(400);
		expect((await res.json()).error).toContain("coupon code isn't valid");
	});
});
