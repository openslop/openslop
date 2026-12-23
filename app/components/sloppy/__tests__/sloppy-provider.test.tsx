// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatOnFinishCallback, ChatOnToolCallCallback } from "ai";
import type { SloppyMessage } from "@/lib/agent/types";
import type { ToolOutcome } from "@/lib/agent/tools/registry";
import { SloppyProvider, useSloppy } from "../sloppy-provider";

const state = vi.hoisted(() => ({
	messages: [] as SloppyMessage[],
	setMessages: vi.fn(),
	sendMessage: vi.fn(),
	stop: vi.fn(),
	addToolOutput: vi.fn(),
	runTool: vi.fn(),
	onToolCall: undefined as ChatOnToolCallCallback<SloppyMessage> | undefined,
	onFinish: undefined as ChatOnFinishCallback<SloppyMessage> | undefined,
	chat: undefined as { id: string; messages: SloppyMessage[] } | undefined,
}));

vi.mock("@ai-sdk/react", () => ({
	useChat: (options: {
		id: string;
		messages: SloppyMessage[];
		onToolCall: typeof state.onToolCall;
		onFinish: typeof state.onFinish;
	}) => {
		state.chat = { id: options.id, messages: options.messages };
		state.onToolCall = options.onToolCall;
		state.onFinish = options.onFinish;
		return {
			messages: state.messages,
			setMessages: state.setMessages,
			sendMessage: state.sendMessage,
			stop: state.stop,
			addToolOutput: state.addToolOutput,
		};
	},
}));

vi.mock("@/lib/project/project-provider", () => ({
	useProjectId: () => "project-1",
	useInitialConversation: () => ({
		id: "c1",
		messages: [{ id: "m0", role: "user", parts: [] }],
	}),
}));

vi.mock("@/lib/agent/tools/use-agent-tools", () => ({
	useAgentTools: () => state.runTool,
}));

vi.mock("slate-react", () => ({ useSlateStatic: () => ({}) }));

vi.mock("@/lib/project/use-project", () => ({
	useProject: () => "medium",
}));

vi.mock("@/lib/connectors/use-default-models", () => ({
	useDefaultModels: () => ({ llm: { provider: "openai", model: "test" } }),
}));

const asked: SloppyMessage = {
	id: "m1",
	role: "user",
	parts: [{ type: "text", text: "make it shorter" }],
};

const pending: SloppyMessage = {
	id: "m2",
	role: "assistant",
	parts: [
		{
			type: "tool-read_script",
			toolCallId: "call-0",
			input: {},
			state: "input-available",
		},
	],
};

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
let control: ReturnType<typeof useSloppy> | undefined;

function Probe({
	onControl,
}: {
	onControl: (control: ReturnType<typeof useSloppy>) => void;
}) {
	onControl(useSloppy());
	return null;
}

beforeEach(() => {
	state.messages = [asked, pending];
	vi.clearAllMocks();
	root = createRoot(container);
	render();
});

function render() {
	act(() => {
		root.render(
			<SloppyProvider>
				<Probe onControl={(next) => (control = next)} />
			</SloppyProvider>,
		);
	});
}

function current() {
	if (!control) throw new Error("SloppyProvider did not render");
	return control;
}

afterEach(() => {
	act(() => root.unmount());
	container.replaceChildren();
});

describe("SloppyProvider stop", () => {
	it("settles the pending tool call when the user stops the turn", () => {
		act(() => current().stop());

		expect(state.stop).toHaveBeenCalledTimes(1);
		expect(state.setMessages).toHaveBeenCalledTimes(1);

		const update = state.setMessages.mock.calls[0]?.[0];
		const settled: SloppyMessage[] = update([asked, pending]);

		expect(settled.at(-1)?.parts).toEqual([
			{
				type: "tool-read_script",
				toolCallId: "call-0",
				input: {},
				state: "output-error",
				errorText: "Stopped by you before the editor finished it",
			},
		]);
	});
});

describe("SloppyProvider new conversation", () => {
	it("opens the conversation the page loaded", () => {
		expect(current().conversationId).toBe("c1");
		expect(state.chat).toEqual({
			id: "c1",
			messages: [{ id: "m0", role: "user", parts: [] }],
		});
	});

	it("starts over in an empty conversation with a new id", () => {
		act(() => current().newConversation());

		expect(current().conversationId).not.toBe("c1");
		expect(state.chat).toEqual({ id: current().conversationId, messages: [] });
	});

	it("doesn't start over while Sloppy is working", () => {
		act(() => current().send("review it"));
		act(() => current().newConversation());

		expect(current().conversationId).toBe("c1");
	});
});

describe("SloppyProvider tool calls", () => {
	const toolCall = {
		type: "tool-call",
		toolCallId: "call-0",
		toolName: "read_script",
		input: {},
	} as const;

	function runToolCall() {
		if (!state.onToolCall) throw new Error("useChat got no onToolCall");
		return state.onToolCall({ toolCall });
	}

	it("hands a finished tool's output back to the model", async () => {
		state.runTool.mockResolvedValueOnce({
			ok: true,
			output: "Tighten act two",
		});
		act(() => current().send("review it"));

		await runToolCall();

		await vi.waitFor(() =>
			expect(state.addToolOutput).toHaveBeenCalledWith({
				tool: "read_script",
				toolCallId: "call-0",
				output: "Tighten act two",
			}),
		);
	});

	it("drops a running tool's output when the user stops", async () => {
		const tool = Promise.withResolvers<ToolOutcome>();
		state.runTool.mockReturnValueOnce(tool.promise);
		act(() => current().send("review it"));

		await runToolCall();
		act(() => current().stop());
		tool.resolve({ ok: true, output: "Tighten act two" });
		await tool.promise;

		expect(state.addToolOutput).not.toHaveBeenCalled();
	});

	it("drops a running tool's output once the turn fails", async () => {
		const tool = Promise.withResolvers<ToolOutcome>();
		state.runTool.mockReturnValueOnce(tool.promise);
		act(() => current().send("review it"));

		await runToolCall();
		act(() =>
			state.onFinish?.({
				message: pending,
				messages: [asked, pending],
				isAbort: false,
				isDisconnect: true,
				isError: true,
				finishReason: undefined,
			}),
		);
		tool.resolve({ ok: true, output: "Tighten act two" });
		await tool.promise;

		expect(state.addToolOutput).not.toHaveBeenCalled();
	});
});

describe("SloppyProvider loading", () => {
	const answered: SloppyMessage = {
		...pending,
		parts: [
			{
				type: "tool-read_script",
				toolCallId: "call-0",
				input: {},
				state: "output-available",
				output: "the script",
			},
		],
	};

	const finish = (finishReason: "tool-calls" | "stop") =>
		act(() =>
			state.onFinish?.({
				message: answered,
				messages: [asked, answered],
				isAbort: false,
				isDisconnect: false,
				isError: false,
				finishReason,
			}),
		);

	beforeEach(() => {
		state.messages = [asked, answered];
		render();
		act(() => current().send("make it shorter"));
	});

	it("keeps working between steps, once every call is answered and before the next is sent", () => {
		finish("tool-calls");

		expect(current().loading).toBe(true);
	});

	it("stops working once a step ends without asking for more calls", () => {
		finish("stop");

		expect(current().loading).toBe(false);
	});

	it("settles the calls a dropped connection left unanswered, and stops working", () => {
		act(() =>
			state.onFinish?.({
				message: pending,
				messages: [asked, pending],
				isAbort: false,
				isDisconnect: true,
				isError: false,
				finishReason: "tool-calls",
			}),
		);

		const update = state.setMessages.mock.lastCall?.[0];
		const settled: SloppyMessage[] = update([asked, pending]);
		expect(settled.at(-1)?.parts[0]).toMatchObject({ state: "output-error" });
		expect(current().loading).toBe(false);
	});

	it("stops working when the user stops the turn", () => {
		act(() => current().stop());

		expect(current().loading).toBe(false);
	});
});
