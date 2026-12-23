import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { userOf } from "../auth";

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
