import { describe, expect, it, vi } from "vitest";

const logger = vi.hoisted(() => ({ error: vi.fn() }));

vi.mock("@/lib/api/logger", () => ({ logger }));
vi.mock("@/lib/supabase/server", () => ({
	createClient: vi.fn(),
}));

import { createClient } from "@/lib/supabase/server";
import { GET } from "../route";

const signIn = (next: string, error: { message: string } | null = null) => {
	vi.mocked(createClient).mockResolvedValue({
		auth: { exchangeCodeForSession: async () => ({ error }) },
	} as never);
	return GET(
		new Request(
			`http://localhost:3000/auth/callback?code=c1&next=${encodeURIComponent(next)}`,
		),
	);
};

describe("GET /auth/callback", () => {
	it("logs Supabase's reason when it sends no code", async () => {
		const res = await GET(
			new Request(
				"http://localhost:3000/auth/callback?error=access_denied&error_description=Email+link+has+expired",
			),
		);
		expect(res.headers.get("location")).toBe(
			"http://localhost:3000/login?error=auth_callback_failed",
		);
		expect(logger.error).toHaveBeenCalledWith(
			{ error: "access_denied", description: "Email link has expired" },
			"Auth callback has no code",
		);
	});

	it("sends a signed-in user on to the page they came for", async () => {
		const res = await signIn("/oauth/consent?authorization_id=a1");

		expect(res.headers.get("location")).toBe(
			"http://localhost:3000/oauth/consent?authorization_id=a1",
		);
	});

	it("never sends a signed-in user to another site", async () => {
		const res = await signIn("https://evil.example/phish");

		expect(res.headers.get("location")).toBe("http://localhost:3000/");
	});

	it("sends the user back to login when Supabase refuses the code, keeping the page they came for", async () => {
		const next = "/oauth/consent?authorization_id=a1";
		const res = await signIn(next, { message: "code expired" });

		const login = new URL(res.headers.get("location") ?? "");
		expect(login.pathname).toBe("/login");
		expect(Object.fromEntries(login.searchParams)).toEqual({
			error: "auth_callback_failed",
			next,
		});
	});
});
