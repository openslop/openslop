import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { stripe } from "../stripe";
import {
	fundsEntriesFor,
	recordFundsEntries,
	constructWebhookEvent,
} from "../webhook";

const upsert = vi.fn();
vi.mock("@/lib/supabase/service", () => ({
	createServiceClient: () => ({ from: () => ({ upsert }) }),
}));

const TOP_UP = { openslop_user_id: "user-1", openslop_credit_usd: "50" };

/** A $50 top-up that a 20% promotion code brought down to $40. */
const PAID_40 = { id: "pi_1", amount_received: 4000, metadata: TOP_UP };

function stubStripe() {
	vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_openslop");
	vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_openslop");
	vi.spyOn(stripe().paymentIntents, "retrieve").mockResolvedValue(
		PAID_40 as never,
	);
	return vi.spyOn(stripe().refunds, "list");
}

let listRefunds: ReturnType<typeof stubStripe>;

beforeEach(() => {
	listRefunds = stubStripe();
});

const PURCHASE = {
	user_id: "user-1",
	amount_usd: 50,
	kind: "purchase" as const,
	source_id: "cs_1",
};

const event = (type: string, object: object) =>
	({ type, data: { object } }) as unknown as Stripe.Event;

describe("fundsEntriesFor", () => {
	it.each([
		"checkout.session.completed",
		"checkout.session.async_payment_succeeded",
	])("adds the full top-up once %s is paid", async (type) => {
		const session = { id: "cs_1", payment_status: "paid", metadata: TOP_UP };

		expect(await fundsEntriesFor(event(type, session))).toEqual([PURCHASE]);
	});

	it("adds the full top-up when a coupon paid for all of it", async () => {
		const session = {
			id: "cs_1",
			payment_status: "no_payment_required",
			metadata: TOP_UP,
		};

		expect(
			await fundsEntriesFor(event("checkout.session.completed", session)),
		).toEqual([PURCHASE]);
	});

	it("waits for a delayed payment to clear", async () => {
		const session = { id: "cs_1", payment_status: "unpaid", metadata: TOP_UP };

		expect(
			await fundsEntriesFor(event("checkout.session.completed", session)),
		).toEqual([]);
	});

	it("ignores the account's payments that aren't top-ups", async () => {
		const session = { id: "cs_1", payment_status: "paid", metadata: {} };

		expect(
			await fundsEntriesFor(event("checkout.session.completed", session)),
		).toEqual([]);
	});

	it("takes back each refund's share of what was paid", async () => {
		listRefunds.mockResolvedValue({
			data: [
				{ id: "re_1", amount: 1000, status: "succeeded" },
				{ id: "re_2", amount: 3000, status: "failed" },
			],
		} as never);

		expect(
			await fundsEntriesFor(
				event("charge.refunded", { id: "ch_1", payment_intent: "pi_1" }),
			),
		).toEqual([
			{
				user_id: "user-1",
				amount_usd: -12.5,
				kind: "refund",
				source_id: "re_1",
			},
		]);
	});

	it("takes back a refund the bank has not settled yet", async () => {
		listRefunds.mockResolvedValue({
			data: [{ id: "re_1", amount: 4000, status: "pending" }],
		} as never);

		expect(
			await fundsEntriesFor(
				event("charge.refunded", { id: "ch_1", payment_intent: "pi_1" }),
			),
		).toEqual([
			{
				user_id: "user-1",
				amount_usd: -50,
				kind: "refund",
				source_id: "re_1",
			},
		]);
	});

	it("takes back a disputed top-up", async () => {
		expect(
			await fundsEntriesFor(
				event("charge.dispute.created", {
					id: "dp_1",
					amount: 4000,
					payment_intent: "pi_1",
				}),
			),
		).toEqual([
			{
				user_id: "user-1",
				amount_usd: -50,
				kind: "refund",
				source_id: "dp_1",
			},
		]);
	});

	it("gives back a disputed top-up's share when the funds are reinstated", async () => {
		expect(
			await fundsEntriesFor(
				event("charge.dispute.funds_reinstated", {
					id: "dp_1",
					amount: 1000,
					payment_intent: "pi_1",
				}),
			),
		).toEqual([
			{
				user_id: "user-1",
				amount_usd: 12.5,
				kind: "refund",
				source_id: "dp_1:reinstated",
			},
		]);
	});

	it("gives back a won dispute's share when it closes", async () => {
		expect(
			await fundsEntriesFor(
				event("charge.dispute.closed", {
					id: "dp_1",
					amount: 4000,
					status: "won",
					payment_intent: "pi_1",
				}),
			),
		).toEqual([
			{
				user_id: "user-1",
				amount_usd: 50,
				kind: "refund",
				source_id: "dp_1:reinstated",
			},
		]);
	});

	it("lands both won signals under one source_id, so both arriving credits once", async () => {
		const dispute = {
			id: "dp_1",
			amount: 4000,
			status: "won",
			payment_intent: "pi_1",
		};

		const reinstated = await fundsEntriesFor(
			event("charge.dispute.funds_reinstated", dispute),
		);
		const closed = await fundsEntriesFor(
			event("charge.dispute.closed", dispute),
		);

		expect(closed).toEqual(reinstated);
	});

	it.each(["lost", "under_review"])(
		"keeps a dispute that closed as %s debited",
		async (status) => {
			expect(
				await fundsEntriesFor(
					event("charge.dispute.closed", {
						id: "dp_1",
						amount: 4000,
						status,
						payment_intent: "pi_1",
					}),
				),
			).toEqual([]);
		},
	);

	it("pairs a failed refund's debit and credit so it nets to zero in any order", async () => {
		expect(
			await fundsEntriesFor(
				event("refund.failed", {
					id: "re_1",
					amount: 1000,
					payment_intent: "pi_1",
				}),
			),
		).toEqual([
			{
				user_id: "user-1",
				amount_usd: -12.5,
				kind: "refund",
				source_id: "re_1",
			},
			{
				user_id: "user-1",
				amount_usd: 12.5,
				kind: "refund",
				source_id: "re_1:failed",
			},
		]);
	});

	it("ignores a failed refund with no payment to credit against", async () => {
		expect(
			await fundsEntriesFor(
				event("refund.failed", {
					id: "re_1",
					amount: 4000,
					payment_intent: null,
				}),
			),
		).toEqual([]);
	});

	it("replays each restoration under the same source_id", async () => {
		const won = event("charge.dispute.closed", {
			id: "dp_1",
			amount: 4000,
			status: "won",
			payment_intent: "pi_1",
		});
		const failed = event("refund.failed", {
			id: "re_1",
			amount: 4000,
			payment_intent: "pi_1",
		});

		expect(await fundsEntriesFor(won)).toEqual(await fundsEntriesFor(won));
		expect(await fundsEntriesFor(failed)).toEqual(
			await fundsEntriesFor(failed),
		);
	});
});

describe("recordFundsEntries", () => {
	beforeEach(() => upsert.mockReset().mockResolvedValue({ error: null }));

	it("adds nothing for a replayed event's rows", async () => {
		await recordFundsEntries([PURCHASE]);

		expect(upsert).toHaveBeenCalledExactlyOnceWith([PURCHASE], {
			onConflict: "source_id",
			ignoreDuplicates: true,
		});
	});

	it("throws when the row doesn't land, so Stripe retries", async () => {
		upsert.mockResolvedValue({ error: { message: "db down" } });

		await expect(recordFundsEntries([PURCHASE])).rejects.toThrow("db down");
	});
});

describe("constructWebhookEvent", () => {
	const payload = JSON.stringify({
		id: "evt_1",
		object: "event",
		type: "checkout.session.completed",
		data: { object: {} },
	});
	const signed = (secret: string) =>
		stripe().webhooks.generateTestHeaderString({ payload, secret });

	it("reads an event Stripe signed", () => {
		expect(constructWebhookEvent(payload, signed("whsec_openslop"))?.id).toBe(
			"evt_1",
		);
	});

	it.each([
		["a forged signature", () => signed("whsec_someone_else")],
		["no signature", () => null],
	])("refuses %s", (_, signature) => {
		expect(constructWebhookEvent(payload, signature())).toBeNull();
	});
});
