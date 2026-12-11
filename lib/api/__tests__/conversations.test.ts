import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SloppyMessage } from "@/lib/agent/types";

type Call = [method: string, ...args: unknown[]];

const db = vi.hoisted(() => ({
	calls: {} as Record<string, Call[]>,
	results: {} as Record<string, unknown>,
}));

/** Records each table's query and answers it with that table's canned result. */
function query(table: string) {
	const calls: Call[] = [];
	const result = () => {
		db.calls[table] = [...(db.calls[table] ?? []), ...calls.splice(0)];
		return Promise.resolve({ data: db.results[table] ?? null, error: null });
	};
	const builder: Record<string, unknown> = {
		then: (resolve: (value: unknown) => unknown) => result().then(resolve),
		maybeSingle: result,
	};
	for (const method of ["select", "eq", "order", "limit", "upsert"])
		builder[method] = (...args: unknown[]) => {
			calls.push([method, ...args]);
			return builder;
		};
	return builder;
}

vi.mock("@/lib/supabase/server", () => ({
	createClient: async () => ({ from: query }),
}));

import { loadConversation, openConversation } from "../conversations";

const asked: SloppyMessage = {
	id: "m1",
	role: "user",
	parts: [{ type: "text", text: "make it shorter" }],
};

beforeEach(() => {
	db.calls = {};
	db.results = {};
});

describe("loadConversation", () => {
	it("opens the newest of the user's conversations in the project", async () => {
		db.results.conversations = { id: "c2" };
		db.results.messages = [{ message: asked }];

		const conversation = await loadConversation("p1", "u1");

		expect(conversation).toEqual({ id: "c2", messages: [asked] });
		expect(db.calls.conversations).toEqual([
			["select", "id"],
			["eq", "project_id", "p1"],
			["eq", "user_id", "u1"],
			["order", "created_at", { ascending: false }],
			["limit", 1],
		]);
		expect(db.calls.messages).toContainEqual(["eq", "conversation_id", "c2"]);
	});

	it("hands out a fresh id, reading no messages, when there is no conversation yet", async () => {
		const conversation = await loadConversation("p1", "u1");

		expect(conversation.messages).toEqual([]);
		expect(conversation.id).toMatch(/^[0-9a-f-]{36}$/);
		expect(db.calls.messages).toBeUndefined();
	});
});

describe("openConversation", () => {
	it("makes the conversation if it is new, leaving an existing one alone", async () => {
		db.results.conversations = { id: "c1" };

		await expect(openConversation("c1", "p1", "u1")).resolves.toBe(true);
		expect(db.calls.conversations?.[0]).toEqual([
			"upsert",
			{ id: "c1", project_id: "p1", user_id: "u1" },
			{ onConflict: "id", ignoreDuplicates: true },
		]);
	});

	it("refuses a conversation that isn't the user's in this project", async () => {
		await expect(openConversation("c1", "p1", "u1")).resolves.toBe(false);
	});
});
