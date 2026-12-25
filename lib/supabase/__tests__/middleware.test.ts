import { describe, expect, it, vi, beforeEach } from "vitest";
import type { SetAllCookies } from "@supabase/ssr";
import { NextRequest } from "next/server";

type CookieWriter = { setAll: SetAllCookies };

const mockGetUser = vi.fn<(cookies: CookieWriter) => Promise<unknown>>();

vi.mock("@supabase/ssr", () => ({
	createServerClient: vi.fn(
		(_url: string, _key: string, { cookies }: { cookies: CookieWriter }) => ({
			auth: { getUser: () => mockGetUser(cookies) },
		}),
	),
}));

import { updateSession } from "../middleware";

function makeRequest(path: string) {
	return new NextRequest(new URL(path, "http://localhost:3000"));
}

describe("middleware - session refresh", () => {
	beforeEach(() => {
		vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test.supabase.co");
		vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
	});

	it("passes through for non-auth routes when authenticated", async () => {
		mockGetUser.mockResolvedValue({
			data: { user: { id: "user-1" } },
			error: null,
		});

		const res = await updateSession(makeRequest("/"));
		expect(res.status).toBe(200);
	});

	it("redirects authenticated user away from /login", async () => {
		mockGetUser.mockResolvedValue({
			data: { user: { id: "user-1" } },
			error: null,
		});

		const res = await updateSession(makeRequest("/login"));
		expect(res.status).toBe(307);
		expect(res.headers.get("location")).toBe("http://localhost:3000/");
	});

	it("does not redirect unauthenticated user from /login", async () => {
		mockGetUser.mockResolvedValue({ data: { user: null }, error: null });

		const res = await updateSession(makeRequest("/login"));
		expect(res.status).toBe(200);
	});

	it("hands the browser the session cookies a refresh wrote", async () => {
		mockGetUser.mockImplementation(async (cookies) => {
			cookies.setAll([{ name: "sb-token", value: "fresh", options: {} }]);
			return { data: { user: null }, error: null };
		});

		const res = await updateSession(makeRequest("/"));

		expect(res.cookies.get("sb-token")?.value).toBe("fresh");
	});

	it("renders the page with the session a refresh wrote, not the spent one", async () => {
		mockGetUser.mockImplementation(async (cookies) => {
			cookies.setAll([{ name: "sb-token", value: "fresh", options: {} }]);
			return { data: { user: { id: "user-1" } }, error: null };
		});
		const request = makeRequest("/");
		request.cookies.set("sb-token", "spent");

		const res = await updateSession(request);

		expect(res.headers.get("x-middleware-request-cookie")).toBe(
			"sb-token=fresh",
		);
	});
});
