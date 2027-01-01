import type { SupabaseClient } from "@supabase/supabase-js";
import { expect, it, vi } from "vitest";
import { ANSWER, type BridgeCall, CALL } from "../bridge";
import { runInOpenProject } from "../run-in-open-project";

type Handler = (message: { payload: unknown }) => void;
type StatusHandler = (status: string) => void;

const openTabs = (tabs: Record<string, { openedAt: number }[]>) => {
	const handlers: Record<string, Handler> = {};
	const sent: BridgeCall[] = [];
	const joined = new Map<string, { config: { private: boolean } }>();
	let onStatus: StatusHandler | undefined;
	const channel = {
		on(type: string, filter: { event: string }, handler: Handler) {
			handlers[`${type}:${filter.event}`] = handler;
			return channel;
		},
		subscribe(handler: StatusHandler) {
			onStatus = handler;
			return channel;
		},
		presenceState: () => tabs,
		send: async ({ event, payload }: { event: string; payload: BridgeCall }) =>
			void (event === CALL && sent.push(payload)),
	};
	const supabase = {
		channel(topic: string, options: { config: { private: boolean } }) {
			joined.set(topic, options);
			return channel;
		},
		removeChannel: async () => joined.clear(),
	} as unknown as SupabaseClient;
	return {
		supabase,
		sent,
		joined,
		status: (status: string) => onStatus?.(status),
		sync: () => handlers["presence:sync"]?.({ payload: {} }),
		answer: (payload: unknown) =>
			handlers[`broadcast:${ANSWER}`]?.({ payload }),
	};
};

it("hands the call to the tab once, however often presence syncs", async () => {
	const tabs = openTabs({ tab: [{ openedAt: 1 }] });
	const input = { title: "Rain Cat" };
	const outcome = runInOpenProject(tabs.supabase, "u1", "set_title", input);

	tabs.sync();
	tabs.sync();
	tabs.answer({
		id: tabs.sent[0]?.id,
		outcome: { ok: true, output: "Set the title." },
	});

	expect(tabs.sent).toEqual([
		{ id: expect.any(String), toolName: "set_title", input },
	]);
	await expect(outcome).resolves.toEqual({
		ok: true,
		output: "Set the title.",
	});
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

it("meets the tab on the user's own private channel, and leaves it once answered", async () => {
	const tabs = openTabs({});
	const outcome = runInOpenProject(tabs.supabase, "u1", "read_title", {});
	expect([...tabs.joined]).toEqual([
		["agent:u1", { config: { private: true } }],
	]);

	tabs.sync();
	await outcome;

	expect([...tabs.joined]).toEqual([]);
});

it.each(["CHANNEL_ERROR", "TIMED_OUT"])(
	"fails the call when the channel reports %s",
	async (status) => {
		const tabs = openTabs({ tab: [{ openedAt: 1 }] });
		const outcome = runInOpenProject(tabs.supabase, "u1", "read_title", {});

		tabs.status(status);

		await expect(outcome).rejects.toThrow(status);
	},
);

it("stops waiting for a tab that never answers", async () => {
	vi.useFakeTimers();
	const tabs = openTabs({ tab: [{ openedAt: 1 }] });
	const outcome = runInOpenProject(tabs.supabase, "u1", "read_title", {});
	tabs.sync();

	await vi.advanceTimersByTimeAsync(5 * 60_000);

	await expect(outcome).resolves.toMatchObject({ ok: false });
});
