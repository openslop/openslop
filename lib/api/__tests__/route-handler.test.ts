import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { bodySchema, hostedModel } from "../generation-schema";
import {
	createHostedRouteHandler,
	createPublicQueryRouteHandler,
	createSessionRouteHandler,
} from "../route-handler";

vi.mock("@/lib/user/balance", async (importOriginal) => ({
	...(await importOriginal()),
	readBalanceUsd: async () => 5,
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({}) }));

const mockGetUser = vi.fn();
vi.mock("../auth", () => ({
	getUser: () => mockGetUser(),
}));

beforeEach(() => {
	mockGetUser.mockResolvedValue({ id: "user-1" });
});

function makeRequest(body: unknown) {
	return new NextRequest("http://localhost/api/test", {
		method: "POST",
		body: JSON.stringify(body),
		headers: { "Content-Type": "application/json" },
	});
}

const schema = bodySchema(hostedModel("image"), {});

describe("createHostedRouteHandler", () => {
	it("returns 400 when prompt is missing", async () => {
		const handler = createHostedRouteHandler({
			schema,
			label: "TestRoute",
			handle: async ({ input }) => NextResponse.json({ prompt: input.prompt }),
		});
		const res = await handler(makeRequest({}));
		expect(res.status).toBe(400);
		expect((await res.json()).error).toBe("prompt is required");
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
