import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../route";

const supabaseAuth = async (_url: string, init: RequestInit) =>
	new Headers(init.headers).get("authorization") === "Bearer ada-token"
		? Response.json({ id: "ada" })
		: Response.json({ code: "bad_jwt" }, { status: 403 });

const listTools = (token: string) =>
	POST(
		new Request("http://localhost:3000/api/mcp", {
			method: "POST",
			headers: {
				authorization: `Bearer ${token}`,
				"content-type": "application/json",
				accept: "application/json, text/event-stream",
			},
			body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
		}),
	);

beforeEach(() => {
	vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
	vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
	vi.stubGlobal("fetch", supabaseAuth);
});

describe("POST /api/mcp", () => {
	it("serves an agent its user signed in", async () => {
		expect((await listTools("ada-token")).status).toBe(200);
	});

	it("turns away an agent whose token Supabase rejects", async () => {
		expect((await listTools("forged-token")).status).toBe(401);
	});
});
