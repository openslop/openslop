import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "../server";

const browser = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
	cookies: async () => ({
		getAll: () => Array.from(browser, ([name, value]) => ({ name, value })),
		set: (name: string, value: string) => browser.set(name, value),
	}),
}));

const SESSION = {
	access_token: "ada-token",
	refresh_token: "ada-refresh",
	token_type: "bearer",
	expires_in: 3600,
	user: { id: "ada" },
};

const supabaseAuth = async (url: string, init: RequestInit) => {
	if (url.endsWith("/verify")) return Response.json(SESSION);
	return new Headers(init.headers).get("authorization") === "Bearer ada-token"
		? Response.json({ id: "ada" })
		: Response.json({ code: "bad_jwt" }, { status: 403 });
};

beforeEach(() => {
	vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
	vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
	vi.stubGlobal("fetch", supabaseAuth);
});

describe("createClient", () => {
	it("keeps a user who signed in on one request signed in on the next", async () => {
		const signIn = await createClient();
		await signIn.auth.verifyOtp({ token_hash: "link", type: "email" });

		const next = await createClient();
		const { data } = await next.auth.getUser();

		expect(data.user?.id).toBe("ada");
	});
});
