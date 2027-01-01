import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SloppyMessage } from "@/lib/agent/types";

type Call = [method: string, ...args: unknown[]];

const db = vi.hoisted(() => ({
	calls: [] as Call[],
	row: null as unknown,
}));

/** Records the query's calls and answers it with the canned row. */
function query() {
	const result = { data: db.row, error: null };
	const builder: Record<string, unknown> = { ...result };
	for (const method of ["select", "eq", "order", "limit", "upsert"])
		builder[method] = (...args: unknown[]) => {
			db.calls.push([method, ...args]);
			return builder;
		};
	builder.maybeSingle = async () => result;
	return builder;
}

vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({ from: query }),
}));

import { loadConversation, openConversation } from "../conversations";
import { rowId } from "../request-schema-fields";

const asked: SloppyMessage = {
	id: "m1",
	role: "user",
	parts: [{ type: "text", text: "make it shorter" }],
};

beforeEach(() => {
	db.calls = [];
	db.row = null;
});

describe("loadConversation", () => {
	it("opens the newest of the user's conversations in the project", async () => {
		db.row = { id: "c2", messages: [{ message: asked }] };

		const conversation = await loadConversation("p1", "u1");

		expect(conversation).toEqual({ id: "c2", messages: [asked] });
		expect(db.calls).toEqual([
			["select", "id, messages(message)"],
			["eq", "project_id", "p1"],
			["eq", "user_id", "u1"],
			["order", "created_at", { ascending: false }],
			["order", "seq", { referencedTable: "messages", ascending: true }],
			["limit", 1],
		]);
	});

	it("hands out a fresh id when there is no conversation yet", async () => {
		const conversation = await loadConversation("p1", "u1");

		expect(conversation.messages).toEqual([]);
		expect(rowId.safeParse(conversation.id).success).toBe(true);
	});
});

describe("openConversation", () => {
	it("makes the conversation if it is new, leaving an existing one alone", async () => {
		db.row = { id: "c1" };

		await expect(openConversation("c1", "p1", "u1")).resolves.toBe(true);
		expect(db.calls[0]).toEqual([
			"upsert",
			{ id: "c1", project_id: "p1", user_id: "u1" },
			{ onConflict: "id", ignoreDuplicates: true },
		]);
	});

	it("refuses a conversation that isn't the user's in this project", async () => {
		await expect(openConversation("c1", "p1", "u1")).resolves.toBe(false);
	});
});
