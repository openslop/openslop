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

vi.mock("../logger", () => ({
	logger: { warn: vi.fn(), error: vi.fn() },
}));

const mockGetUser = vi.fn();
vi.mock("../auth", () => ({
	getUser: () => mockGetUser(),
}));

beforeEach(() => {
	mockGetUser.mockResolvedValue({ id: "user-1" });
});

const VALID_BODY = { prompt: "hello", model: "Seedream 5 Lite" };

function makeRequest(body: unknown) {
	return new NextRequest("http://localhost/api/test", {
		method: "POST",
		body: JSON.stringify(body),
		headers: { "Content-Type": "application/json" },
	});
}

const schema = bodySchema(hostedModel("image"), {});

function makeHandler(
	handle?: Parameters<typeof createHostedRouteHandler>[0]["handle"],
) {
	return createHostedRouteHandler({
		schema,
		label: "TestRoute",
		handle:
			handle ??
			(async ({ input }) =>
				NextResponse.json({ ok: true, prompt: input.prompt })),
	});
}

describe("createHostedRouteHandler", () => {
	it("returns 401 when the user is not authenticated", async () => {
		mockGetUser.mockResolvedValue(null);
		const handle = vi.fn(async () => NextResponse.json({}));
		const handler = makeHandler(handle);
		const res = await handler(makeRequest({ prompt: "hello" }));
		expect(res.status).toBe(401);
		expect(handle).not.toHaveBeenCalled();
	});

	it("returns 400 when prompt is missing", async () => {
		const handler = makeHandler();
		const res = await handler(makeRequest({}));
		expect(res.status).toBe(400);
		expect((await res.json()).error).toBe("prompt is required");
	});

	it("returns 400 when body is null", async () => {
		const handler = makeHandler();
		const res = await handler(makeRequest(null));
		expect(res.status).toBe(400);
		expect((await res.json()).error).toBe("Request body must be a JSON object");
	});

	it("returns 400 for invalid model", async () => {
		const handler = makeHandler();
		const res = await handler(
			makeRequest({ prompt: "hello", model: "unknown" }),
		);
		expect(res.status).toBe(400);
		const json = await res.json();
		expect(json.error).toContain("Invalid model");
		expect(json.error).toContain("Seedream 5 Lite");
	});

	// The name is what says which provider serves the model, so it survives the
	// boundary; only the code that reaches a vendor turns it into that vendor's id.
	it("passes the model through by name, with the provider it runs on", async () => {
		const handle = vi.fn(async () => NextResponse.json({ done: true }));
		const handler = makeHandler(handle);
		await handler(makeRequest({ prompt: "hello", model: "Seedream 5 Lite" }));

		expect(handle).toHaveBeenCalledWith(
			expect.objectContaining({
				user: expect.objectContaining({ id: "user-1" }),
				input: expect.objectContaining({
					prompt: "hello",
					provider: "openslop",
					model: "Seedream 5 Lite",
				}),
			}),
		);
	});

	it("returns successful response when valid", async () => {
		const handler = makeHandler();
		const res = await handler(makeRequest(VALID_BODY));
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ ok: true, prompt: "hello" });
	});

	it("returns 500 with a generic message, not the internal error", async () => {
		const handler = makeHandler(async () => {
			throw new Error("boom");
		});
		const res = await handler(makeRequest(VALID_BODY));
		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ error: "TestRoute failed" });
	});

	it("answers a generic 500 for non-Error throws too", async () => {
		const handler = makeHandler(async () => {
			throw "raw string failure";
		});
		const res = await handler(makeRequest(VALID_BODY));
		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ error: "TestRoute failed" });
	});
});

describe("createSessionRouteHandler", () => {
	function makeUserHandler() {
		return createSessionRouteHandler({
			schema,
			label: "TestUserRoute",
			handle: async ({ input }) => NextResponse.json({ prompt: input.prompt }),
		});
	}

	it("returns 401 when the user is not authenticated", async () => {
		mockGetUser.mockResolvedValue(null);
		const res = await makeUserHandler()(makeRequest({ prompt: "hello" }));
		expect(res.status).toBe(401);
	});

	it("allows signed-in users", async () => {
		const res = await makeUserHandler()(makeRequest(VALID_BODY));
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ prompt: "hello" });
	});

	it("returns 400 for an invalid body", async () => {
		const res = await makeUserHandler()(makeRequest({}));
		expect(res.status).toBe(400);
	});

	it("returns 400 for a body that is not JSON", async () => {
		const res = await makeUserHandler()(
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
