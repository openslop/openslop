import type { SupabaseClient } from "@supabase/supabase-js";
import { expect, it } from "vitest";
import { ANSWER, type BridgeCall, CALL } from "../bridge";
import { runInOpenProject } from "../run-in-open-project";

type Handler = (message: { payload: unknown }) => void;

const openTabs = (tabs: Record<string, { openedAt: number }[]>) => {
	const handlers: Record<string, Handler> = {};
	const sent: BridgeCall[] = [];
	const channel = {
		on(type: string, filter: { event: string }, handler: Handler) {
			handlers[`${type}:${filter.event}`] = handler;
			return channel;
		},
		subscribe: () => channel,
		presenceState: () => tabs,
		send: async ({ event, payload }: { event: string; payload: BridgeCall }) =>
			void (event === CALL && sent.push(payload)),
	};
	const supabase = {
		channel: () => channel,
		removeChannel: async () => "ok",
	} as unknown as SupabaseClient;
	return {
		supabase,
		sent,
		sync: () => handlers["presence:sync"]?.({ payload: {} }),
		answer: (payload: unknown) =>
			handlers[`broadcast:${ANSWER}`]?.({ payload }),
	};
};

it("hands the call to the tab once, however often presence syncs", async () => {
	const tabs = openTabs({ tab: [{ openedAt: 1 }] });
	const outcome = runInOpenProject(tabs.supabase, "u1", "read_title", {});

	tabs.sync();
	tabs.sync();
	tabs.answer({
		id: tabs.sent[0]?.id,
		outcome: { ok: true, output: "Rain Cat" },
	});

	expect(tabs.sent).toHaveLength(1);
	await expect(outcome).resolves.toEqual({ ok: true, output: "Rain Cat" });
});

it("waits for its own answer, not one meant for another call", async () => {
	const tabs = openTabs({ tab: [{ openedAt: 1 }] });
	const outcome = runInOpenProject(tabs.supabase, "u1", "read_script", {});

	tabs.sync();
	tabs.answer({
		id: crypto.randomUUID(),
		outcome: { ok: true, output: "another call's output" },
	});
	tabs.answer({
		id: tabs.sent[0]?.id,
		outcome: { ok: true, output: "the script" },
	});

	await expect(outcome).resolves.toEqual({ ok: true, output: "the script" });
});

it("asks for a project tab when none is open, sending nothing", async () => {
	const tabs = openTabs({});
	const outcome = runInOpenProject(tabs.supabase, "u1", "read_title", {});

	tabs.sync();

	await expect(outcome).resolves.toMatchObject({ ok: false });
	expect(tabs.sent).toEqual([]);
});
