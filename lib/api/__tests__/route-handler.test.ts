import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { bodySchema, hostedModel } from "../generation-schema";
import {
	createHostedRouteHandler,
	createPublicQueryRouteHandler,
	createSessionParamRouteHandler,
	createSessionRouteHandler,
} from "../route-handler";

const mockReadBalanceUsd = vi.fn();
vi.mock("@/lib/user/balance", async (importOriginal) => ({
	...(await importOriginal()),
	readBalanceUsd: () => mockReadBalanceUsd(),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));

const mockGetUser = vi.fn();
vi.mock("../auth", () => ({
	getUser: () => mockGetUser(),
}));

beforeEach(() => {
	mockGetUser.mockResolvedValue({ id: "user-1" });
	mockReadBalanceUsd.mockResolvedValue(5);
});

const schema = bodySchema(hostedModel("image"), {});

describe("createHostedRouteHandler", () => {
	it("returns 400 when prompt is missing", async () => {
		const handler = createHostedRouteHandler({
			schema,
			label: "TestRoute",
			handle: async ({ input }) => NextResponse.json({ prompt: input.prompt }),
		});
		const res = await handler(
			new NextRequest("http://localhost/api/test", {
				method: "POST",
				body: "{}",
			}),
		);
		expect(res.status).toBe(400);
		expect((await res.json()).error).toBe("prompt is required");
	});

	it("turns a caller away for who they are, then for their balance, before reading the input", async () => {
		const handler = createHostedRouteHandler({
			schema,
			label: "TestRoute",
			handle: async () => NextResponse.json({}),
		});
		const sendBadInput = () =>
			handler(
				new NextRequest("http://localhost/api/test", {
					method: "POST",
					body: "{",
				}),
			);

		mockReadBalanceUsd.mockResolvedValue(0);
		expect((await sendBadInput()).status).toBe(402);

		mockGetUser.mockResolvedValue(null);
		expect((await sendBadInput()).status).toBe(401);
	});
});

describe("createSessionRouteHandler", () => {
	it("returns 400 for a body that is not JSON", async () => {
		const handler = createSessionRouteHandler({
			schema,
			label: "TestUserRoute",
			handle: async ({ input }) => NextResponse.json({ prompt: input.prompt }),
		});
		const res = await handler(
			new NextRequest("http://localhost/api/test", {
				method: "POST",
				body: "{ prompt:",
			}),
		);
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ error: "Invalid JSON" });
	});
});

describe("createSessionParamRouteHandler", () => {
	it("says a path names nothing only to someone signed in", async () => {
		const handler = createSessionParamRouteHandler({
			schema: z.object({ id: z.uuid() }),
			label: "TestParamRoute",
			handle: async ({ params }) => NextResponse.json(params),
		});
		const open = (id: string) =>
			handler(new NextRequest("http://localhost/api/test"), {
				params: Promise.resolve({ id }),
			});

		expect((await open("nope")).status).toBe(404);

		mockGetUser.mockResolvedValue(null);
		expect((await open("nope")).status).toBe(401);
	});
});

describe("createPublicQueryRouteHandler", () => {
	const handler = createPublicQueryRouteHandler({
		schema: z.object({ email: z.string({ error: "email is required" }) }),
		label: "TestQueryRoute",
		handle: async ({ input }) => NextResponse.json(input),
	});

	it("reads its input from the query string, signed in or not", async () => {
		mockGetUser.mockResolvedValue(null);
		const res = await handler(
			new NextRequest("http://localhost/api/test?email=a%40b.co"),
		);
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ email: "a@b.co" });
	});

	it("returns 400 when the query does not fit the schema", async () => {
		const res = await handler(new NextRequest("http://localhost/api/test"));
		expect(res.status).toBe(400);
		expect(await res.json()).toEqual({ error: "email is required" });
	});
});
