import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { getUser, userOf } from "../auth";

const mockCreateClient = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
	createClient: () => mockCreateClient(),
}));

const clientAnswering = (fetch: typeof globalThis.fetch) =>
	createClient("https://project.supabase.co", "anon-key", {
		auth: { persistSession: false },
		global: { fetch },
	});

describe("userOf", () => {
	it("reads a rejected token as signed out", async () => {
		const supabase = clientAnswering(async () =>
			Response.json({ code: "bad_jwt", msg: "invalid JWT" }, { status: 403 }),
		);

		expect(await userOf(supabase, "token")).toBeNull();
	});

	it("throws when Supabase Auth is unreachable", async () => {
		const supabase = clientAnswering(async () => {
			throw new TypeError("fetch failed");
		});

		await expect(userOf(supabase, "token")).rejects.toThrow("fetch failed");
	});
});

const base64url = (value: object) =>
	Buffer.from(JSON.stringify(value)).toString("base64url");

const signInWith = async (claims: object) => {
	const supabase = clientAnswering(async () => Response.json({ id: "ada" }));
	const exp = Math.floor(Date.now() / 1000) + 3600;
	await supabase.auth.setSession({
		access_token: `${base64url({ alg: "HS256" })}.${base64url({ exp, ...claims })}.c2ln`,
		refresh_token: "refresh",
	});
	mockCreateClient.mockResolvedValue(supabase);
};

describe("getUser", () => {
	it("returns the user signed in to the app", async () => {
		await signInWith({ sub: "ada" });

		expect((await getUser())?.id).toBe("ada");
	});

	it("reads an agent's token as signed out", async () => {
		await signInWith({ sub: "ada", client_id: "agent" });

		expect(await getUser()).toBeNull();
	});
});
