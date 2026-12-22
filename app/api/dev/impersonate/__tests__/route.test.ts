import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { GET } from "../route";

vi.mock("@/lib/supabase/service", () => ({ createServiceClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/api/logger", () => ({ logger: { error: vi.fn() } }));

describe("GET /api/dev/impersonate", () => {
	it("signs nobody in as another user in production", async () => {
		vi.stubEnv("NODE_ENV", "production");

		const res = await GET(
			new NextRequest(
				"http://localhost:3000/api/dev/impersonate?email=someone@example.com",
			),
		);

		expect(res.status).toBe(404);
	});
});
