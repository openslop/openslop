import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { userOf } from "../auth";

const clientAnswering = (fetch: typeof globalThis.fetch) =>
	createClient("https://project.supabase.co", "anon-key", {
		auth: { persistSession: false },
		global: { fetch },
	});

const answer = (status: number, body: object) => async () =>
	Response.json(body, { status });

const unreachable = async () => {
	throw new TypeError("fetch failed");
};

describe("userOf", () => {
	it("reads the user a valid token belongs to", async () => {
		const supabase = clientAnswering(
			answer(200, { id: "user-1", aud: "authenticated" }),
		);

		expect(await userOf(supabase, "token")).toMatchObject({ id: "user-1" });
	});

	it("reads an expired or forged token as signed out", async () => {
		const supabase = clientAnswering(
			answer(403, { code: "bad_jwt", msg: "invalid JWT" }),
		);

		expect(await userOf(supabase, "token")).toBeNull();
	});

	it("reads a client with no session as signed out", async () => {
		expect(await userOf(clientAnswering(unreachable))).toBeNull();
	});

	it("throws when Supabase Auth is unreachable", async () => {
		await expect(userOf(clientAnswering(unreachable), "token")).rejects.toThrow(
			"fetch failed",
		);
	});

	it("throws when Supabase Auth is throttled", async () => {
		const supabase = clientAnswering(
			answer(429, { code: "over_request_rate_limit", msg: "Rate limited" }),
		);

		await expect(userOf(supabase, "token")).rejects.toThrow("Rate limited");
	});

	it("throws when Supabase Auth fails", async () => {
		const supabase = clientAnswering(
			answer(500, { code: "unexpected_failure", msg: "Database error" }),
		);

		await expect(userOf(supabase, "token")).rejects.toThrow("Database error");
	});
});
