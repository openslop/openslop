// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ToolOutcome } from "@/lib/agent/tools/registry";
import { AgentBridge } from "../agent-bridge";

type Broadcast = (message: { payload: unknown }) => Promise<void>;

const state = vi.hoisted(() => ({
	runTool: vi.fn(),
	sinks: [] as string[][],
	answers: [] as unknown[],
	onCall: undefined as Broadcast | undefined,
	tab: "",
	onStatus: undefined as ((status: string) => void) | undefined,
	track: vi.fn(),
}));

vi.mock("slate-react", () => ({ useSlateStatic: () => ({}) }));

vi.mock("@/lib/agent/tools/use-agent-tools", () => ({
	useAgentTools: () => state.runTool,
}));

vi.mock("@/lib/user/use-account", () => ({
	useAccount: <T,>(select: (state: { user: { id: string } }) => T) =>
		select({ user: { id: "user-1" } }),
}));

vi.mock("../../canvas/workspace-context", () => ({
	useOpenWorkspace: () => () => {},
}));

vi.mock("@/lib/script/script-writer", () => ({
	createScriptSink: () => {
		const written: string[] = [];
		state.sinks.push(written);
		return {
			write: (chunk: string) => void written.push(chunk),
			flush: () => {},
		};
	},
}));

vi.mock("@/lib/supabase/client", () => ({
	createClient: () => {
		const channel = {
			on: (_type: string, _filter: unknown, handler: Broadcast) => {
				state.onCall = handler;
				return channel;
			},
			presenceState: () => ({ [state.tab]: [{ openedAt: 1 }] }),
			subscribe: (onStatus: (status: string) => void) => {
				state.onStatus = onStatus;
				return channel;
			},
			track: state.track,
			send: async ({ payload }: { payload: unknown }) =>
				void state.answers.push(payload),
		};
		return {
			channel: (
				_name: string,
				{ config }: { config: { presence: { key: string } } },
			) => {
				state.tab = config.presence.key;
				return channel;
			},
			realtime: { setAuth: async () => {} },
			removeChannel: async () => {},
		};
	},
}));

let container: HTMLDivElement;
let root: Root;

beforeEach(async () => {
	state.runTool.mockReset();
	state.track.mockReset();
	state.sinks = [];
	state.answers = [];
	container = document.createElement("div");
	root = createRoot(container);
	await act(async () => root.render(<AgentBridge />));
});

afterEach(() => {
	act(() => root.unmount());
});

const call = (input: unknown) =>
	act(() =>
		state.onCall?.({
			payload: {
				id: crypto.randomUUID(),
				toolName: "write_script",
				input,
			},
		}),
	);

describe("AgentBridge", () => {
	it("writes a write_script call's OSML onto the canvas once its input parses", async () => {
		state.runTool.mockResolvedValue({
			ok: true,
			output: "Wrote a new script",
		} satisfies ToolOutcome);

		await call({ osml: "<scene/>" });

		expect(state.sinks).toEqual([["<scene/>"]]);
	});

	it("never opens a script writer, which clears the script, for write_script input that doesn't parse", async () => {
		state.runTool.mockResolvedValue({
			ok: false,
			errorText: "write_script cannot take that input",
		} satisfies ToolOutcome);

		await call({ script: "<scene/>" });

		expect(state.sinks).toEqual([]);
		expect(state.answers).toEqual([
			expect.objectContaining({
				outcome: { ok: false, errorText: expect.any(String) },
			}),
		]);
	});

	it("keeps the time its tab opened when the connection drops and comes back", () => {
		vi.useFakeTimers();
		state.onStatus?.("SUBSCRIBED");
		vi.advanceTimersByTime(60_000);
		state.onStatus?.("SUBSCRIBED");
		vi.useRealTimers();

		const [[opened], [reconnected]] = state.track.mock.calls;
		expect(reconnected).toEqual(opened);
	});
});
