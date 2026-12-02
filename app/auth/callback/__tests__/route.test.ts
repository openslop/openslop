import { describe, expect, it, vi } from "vitest";

const logger = vi.hoisted(() => ({ error: vi.fn() }));

vi.mock("@/lib/api/logger", () => ({ logger }));
vi.mock("@/lib/supabase/server", () => ({
	createClient: vi.fn(),
}));

import { GET } from "../route";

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
});
