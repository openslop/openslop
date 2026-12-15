import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../route";

vi.mock("@/lib/api/logger", () => ({ logger: { error: vi.fn() } }));

vi.mock("@/lib/agent/mcp/server", () => ({
	handleMcp: async () => new Response("handled"),
}));

const call = () =>
	POST(
		new Request("https://openslop.test/api/mcp", {
			method: "POST",
			headers: { authorization: "Bearer agent-token" },
		}),
	);

describe("POST /api/mcp", () => {
	beforeEach(() => {
		vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
		vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
	});

	it("sends an agent with a rejected token back through OAuth", async () => {
		vi.stubGlobal("fetch", async () =>
			Response.json({ code: "bad_jwt", msg: "invalid JWT" }, { status: 403 }),
		);

		const response = await call();

		expect(response.status).toBe(401);
		expect(response.headers.get("WWW-Authenticate")).toContain(
			"https://openslop.test/.well-known/oauth-protected-resource",
		);
	});

	it("answers a Supabase Auth outage as a failure, not a sign-out", async () => {
		vi.stubGlobal("fetch", async () => {
			throw new TypeError("fetch failed");
		});

		const response = await call();

		expect(response.status).toBe(500);
		expect(response.headers.get("WWW-Authenticate")).toBeNull();
	});
});
