// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { Editor } from "slate";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ToolOutcome } from "@/lib/agent/tools/registry";
import { makeEditor } from "@/lib/canvas/__tests__/_assets";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { withScenes } from "@/lib/canvas/editor/with-scenes";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { getContentElements } from "@/lib/canvas/scenes";
import { AgentBridge } from "../agent-bridge";
import {
	EditorPanelProvider,
	useEditorPanel,
} from "@/app/components/canvas/panel/editor-panel-context";
import {
	useShowWorkspace,
	WorkspaceProvider,
} from "@/app/components/canvas/workspace-context";

type Broadcast = (message: { payload: unknown }) => Promise<void>;

const state = vi.hoisted(() => ({
	runTool: vi.fn(),
	answers: [] as unknown[],
	onCall: undefined as Broadcast | undefined,
	onStatus: undefined as ((status: string) => void) | undefined,
	tracked: [] as unknown[],
	tab: "",
	joined: undefined as { topic: string; private: boolean } | undefined,
}));

let editor: Editor;
vi.mock("slate-react", () => ({ useSlateStatic: () => editor }));

vi.mock("@/lib/agent/tools/use-agent-tools", () => ({
	useAgentTools: () => state.runTool,
}));

vi.mock("@/lib/user/use-account", () => ({
	useAccount: <T,>(select: (state: { user: { id: string } }) => T) =>
		select({ user: { id: "user-1" } }),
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
			track: async (presence: unknown) => void state.tracked.push(presence),
			send: async ({ payload }: { payload: unknown }) =>
				void state.answers.push(payload),
		};
		return {
			channel: (
				topic: string,
				{ config }: { config: { private: boolean; presence: { key: string } } },
			) => {
				state.tab = config.presence.key;
				state.joined = { topic, private: config.private };
				return channel;
			},
			realtime: { setAuth: async () => {} },
			removeChannel: async () => {
				state.onCall = undefined;
			},
		};
	},
}));

let root: Root;
type Panel = ReturnType<typeof useEditorPanel>;
let panel: Panel;
let showWorkspace: boolean;

function Reader({
	onRead,
}: {
	onRead: (panel: Panel, showWorkspace: boolean) => void;
}) {
	onRead(useEditorPanel(), useShowWorkspace());
	return null;
}

function renderBridge() {
	act(() =>
		root.render(
			<WorkspaceProvider>
				<EditorPanelProvider>
					<AgentBridge />
					<Reader
						onRead={(read, show) => {
							panel = read;
							showWorkspace = show;
						}}
					/>
				</EditorPanelProvider>
			</WorkspaceProvider>,
		),
	);
}

beforeEach(() => {
	editor = withScenes(makeEditor([scene([content("speech", "old", "Old")])]));
	state.answers = [];
	state.tracked = [];
	root = createRoot(document.createElement("div"));
	renderBridge();
});

afterEach(() => {
	act(() => root.unmount());
});

const script = () =>
	getContentElements(editor.children).map(getElementBodyText);

const call = (
	input: unknown,
	toolName = "write_script",
	id: string = crypto.randomUUID(),
) =>
	act(() =>
		state.onCall?.({
			payload: {
				id,
				toolName,
				input,
			},
		}),
	);

describe("AgentBridge", () => {
	it("opens an empty workspace without Sloppy and preserves a panel the user opens", async () => {
		act(() => root.render(null));
		editor = makeEditor([]);
		renderBridge();
		state.runTool.mockResolvedValue({ ok: true, output: "My slop" });

		expect(showWorkspace).toBe(false);
		expect(panel.active).toBeNull();

		await call({}, "read_title");

		expect(showWorkspace).toBe(true);
		expect(panel.active).toBeNull();

		act(() => panel.setActive("assets"));
		await call({}, "read_title");

		expect(panel.active).toBe("assets");
	});

	it("answers the call it was sent with what the tool returned", async () => {
		const id = "3f0c2f3e-8a53-4c55-9d0e-0a6f5b1c7d21";
		state.runTool.mockResolvedValue({
			ok: true,
			output: "My slop",
		} satisfies ToolOutcome);

		await call({}, "read_title", id);

		expect(state.answers).toEqual([
			{ id, outcome: { ok: true, output: "My slop" } },
		]);
	});

	it("takes calls only on the user's own private channel", () => {
		expect(state.joined).toEqual({ topic: "agent:user-1", private: true });
	});

	it("takes no more calls once the user leaves the project", async () => {
		act(() => root.render(null));

		await call({}, "read_title");

		expect(state.runTool).not.toHaveBeenCalled();
	});

	it("leaves a call to the project tab opened after it", async () => {
		state.runTool.mockResolvedValue({
			ok: true,
			output: "Wrote a new script",
		} satisfies ToolOutcome);
		state.tab = "a newer tab";

		await call({ osml: "<speech>New</speech>" });

		expect(state.runTool).not.toHaveBeenCalled();
		expect(script()).toEqual(["Old"]);
		expect(state.answers).toEqual([]);
	});

	it("replaces the script with a write_script call's OSML", async () => {
		state.runTool.mockResolvedValue({
			ok: true,
			output: "Wrote a new script",
		} satisfies ToolOutcome);

		await call({ osml: "<speech>New</speech>" });

		expect(script()).toEqual(["New"]);
	});

	it("keeps the script when write_script input doesn't parse", async () => {
		state.runTool.mockResolvedValue({
			ok: false,
			errorText: "write_script cannot take that input",
		} satisfies ToolOutcome);

		await call({ script: "<speech>New</speech>" });

		expect(script()).toEqual(["Old"]);
		expect(state.answers).toEqual([
			expect.objectContaining({
				outcome: { ok: false, errorText: expect.any(String) },
			}),
		]);
	});

	it("answers a wait before the agent's client gives up on it", async () => {
		vi.useFakeTimers();
		state.runTool.mockImplementation(async (_call, interrupted) => {
			await interrupted();
			return { ok: true, output: "- n1: generating" };
		});

		const answered = call({ ids: ["n1"] }, "wait_for_generation");
		await vi.advanceTimersByTimeAsync(59_000);
		await answered;

		expect(state.answers).toHaveLength(1);
	});

	it("keeps the script on a call to a tool that writes none", async () => {
		state.runTool.mockResolvedValue({
			ok: true,
			output: "My slop",
		} satisfies ToolOutcome);

		await call({}, "read_title");

		expect(script()).toEqual(["Old"]);
	});

	it("keeps the time its tab opened when it reconnects", () => {
		vi.useFakeTimers();
		state.onStatus?.("SUBSCRIBED");
		vi.advanceTimersByTime(60_000);
		state.onStatus?.("SUBSCRIBED");

		const [opened, reconnected] = state.tracked;
		expect(opened).toEqual({ openedAt: expect.any(Number) });
		expect(reconnected).toEqual(opened);
	});
});
