import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../route";

const supabaseAuth = async (_url: string, init: RequestInit) =>
	new Headers(init.headers).get("authorization") === "Bearer ada-token"
		? Response.json({ id: "ada" })
		: Response.json({ code: "bad_jwt" }, { status: 403 });

class RealtimeWithNoTabOpen {
	readyState = 1;
	onopen = () => {};
	onmessage = (_message: { data: string }) => {};

	constructor() {
		queueMicrotask(() => this.onopen());
	}

	close() {}

	send(frame: string) {
		const [joinRef, ref, topic, event, payload] = JSON.parse(frame);
		if (event !== "phx_join") return;
		const answer = (name: string, body: object) =>
			this.onmessage({
				data: JSON.stringify([joinRef, ref, topic, name, body]),
			});
		if (payload.access_token !== "ada-token" || topic !== "realtime:agent:ada")
			return answer("phx_reply", { status: "error", response: {} });
		answer("phx_reply", { status: "ok", response: {} });
		answer("presence_state", {});
	}
}

const post = (token: string, call: object) =>
	POST(
		new Request("http://localhost:3000/api/mcp", {
			method: "POST",
			headers: {
				authorization: `Bearer ${token}`,
				"content-type": "application/json",
				accept: "application/json, text/event-stream",
			},
			body: JSON.stringify({ jsonrpc: "2.0", id: 1, ...call }),
		}),
	);

const listTools = (token: string) => post(token, { method: "tools/list" });

beforeEach(() => {
	vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
	vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
	vi.stubGlobal("fetch", supabaseAuth);
});

describe("POST /api/mcp", () => {
	it("serves an agent its user signed in", async () => {
		expect((await listTools("ada-token")).status).toBe(200);
	});

	it("reaches the user's project tabs as that user", async () => {
		vi.stubGlobal("WebSocket", RealtimeWithNoTabOpen);

		const response = await post("ada-token", {
			method: "tools/call",
			params: { name: "read_title", arguments: {} },
		});

		expect((await response.json()).result.content).toEqual([
			{ type: "text", text: "Open a project in OpenSlop, then retry." },
		]);
	});

	it("turns away an agent whose token Supabase rejects", async () => {
		expect((await listTools("forged-token")).status).toBe(401);
	});
});
