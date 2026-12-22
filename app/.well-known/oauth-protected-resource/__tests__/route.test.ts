import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/mcp/route";
import { GET } from "../route";

beforeEach(() => {
	vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
	vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
});

describe("MCP sign-in discovery", () => {
	it("sends an agent with no token to sign in with Supabase for the MCP endpoint", async () => {
		const challenge = await POST(
			new Request("https://app.openslop.ai/api/mcp", { method: "POST" }),
		);
		const metadata = GET(
			new Request(
				"https://app.openslop.ai/.well-known/oauth-protected-resource",
			),
		);

		expect(challenge.status).toBe(401);
		expect(challenge.headers.get("www-authenticate")).toBe(
			'Bearer resource_metadata="https://app.openslop.ai/.well-known/oauth-protected-resource"',
		);
		expect(await metadata.json()).toEqual({
			resource: "https://app.openslop.ai/api/mcp",
			authorization_servers: ["https://abc.supabase.co/auth/v1"],
		});
	});
});
