// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createUIMessageStreamResponse, type UIMessageChunk } from "ai";
import type { ElementState } from "@/lib/agent/element-state";
import type { SloppyMessage } from "@/lib/agent/types";
import type { ToolOutcome } from "@/lib/agent/tools/registry";
import { SloppyProvider, useSloppy } from "../sloppy-provider";

const { runTool, fetchOrThrow } = vi.hoisted(() => ({
	runTool: vi.fn(),
	fetchOrThrow: vi.fn(),
}));

vi.mock("@/lib/clients/http", () => ({ fetchOrThrow }));
vi.mock("@/lib/toast-error", () => ({ toastError: vi.fn() }));
vi.mock("@/lib/project/project-provider", () => ({
	useProjectId: () => "project-1",
	useInitialTranscript: () => [],
}));
vi.mock("@/lib/agent/tools/use-agent-tools", () => ({
	useAgentTools: (onGenerationSettled: typeof finishGeneration) => {
		finishGeneration = onGenerationSettled;
		return runTool;
	},
}));
vi.mock("slate-react", () => ({ useSlateStatic: () => ({}) }));
vi.mock("@/lib/project/use-project", () => ({ useProject: () => "medium" }));
vi.mock("@/lib/connectors/use-default-models", () => ({
	useDefaultModels: () => ({ text: { provider: "openai", model: "test" } }),
}));

type Step = {
	sent: SloppyMessage[];
	stream: (...chunks: UIMessageChunk[]) => void;
	close: () => void;
	fail: () => void;
};

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
let sloppy: ReturnType<typeof useSloppy>;
let steps: Step[];
let finishGeneration: (elements: ElementState[]) => void;

function Probe({ onRender }: { onRender: (control: typeof sloppy) => void }) {
	onRender(useSloppy());
	return null;
}

const text = (id: string): UIMessageChunk[] => [
	{ type: "text-start", id },
	{ type: "text-delta", id, delta: "ok boss" },
	{ type: "text-end", id },
];

const readScript: UIMessageChunk = {
	type: "tool-input-available",
	toolCallId: "call-1",
	toolName: "read_script",
	input: {},
};

const begin = (messageId: string): UIMessageChunk[] => [
	{ type: "start", messageId },
	{ type: "start-step" },
];

const end = (finishReason: "stop" | "tool-calls"): UIMessageChunk[] => [
	{ type: "finish-step" },
	{ type: "finish", finishReason },
];

const settle = (run: () => void) =>
	act(async () => {
		run();
		await new Promise((resolve) => setTimeout(resolve, 20));
	});

const reply = (step: Step, id: string) =>
	settle(() => {
		step.stream(...begin(id), ...text(id), ...end("stop"));
		step.close();
	});

const textsOf = (message: SloppyMessage | undefined) =>
	message?.parts.flatMap((part) => (part.type === "text" ? [part.text] : []));

const queuedTexts = () => sloppy.queued.map((message) => message.text);

beforeEach(async () => {
	steps = [];
	fetchOrThrow.mockImplementation(async (_url: string, init: RequestInit) => {
		const { readable, writable } = new TransformStream<
			UIMessageChunk,
			UIMessageChunk
		>();
		const writer = writable.getWriter();
		const drop = () => void writer.abort(new Error("dropped")).catch(() => {});
		init.signal?.addEventListener("abort", drop);
		steps.push({
			sent: JSON.parse(String(init.body)).messages,
			stream: (...chunks) => {
				for (const chunk of chunks) void writer.write(chunk).catch(() => {});
			},
			close: () => void writer.close().catch(() => {}),
			fail: drop,
		});
		return createUIMessageStreamResponse({ stream: readable });
	});
	root = createRoot(container);
	await settle(() =>
		root.render(
			<SloppyProvider>
				<Probe onRender={(control) => (sloppy = control)} />
			</SloppyProvider>,
		),
	);
	await settle(() => sloppy.send("write a script"));
});

afterEach(() => act(() => root.unmount()));

it("stops working once the user leaves the project", async () => {
	const tool = Promise.withResolvers<ToolOutcome>();
	runTool.mockReturnValueOnce(tool.promise);
	await settle(() => {
		steps[0].stream(...begin("a1"), readScript, ...end("tool-calls"));
		steps[0].close();
	});

	await settle(() => root.render(null));
	await settle(() => tool.resolve({ ok: true, output: "the script" }));

	expect(steps).toHaveLength(1);
});

describe("messages sent while Sloppy works", () => {
	it("holds them until the turn ends, then sends them together in order", async () => {
		await settle(() => sloppy.send("add a cat"));
		await settle(() => sloppy.send("add a dog"));

		expect(steps).toHaveLength(1);
		expect(queuedTexts()).toEqual(["add a cat", "add a dog"]);

		await reply(steps[0], "a1");

		expect(steps).toHaveLength(2);
		expect(textsOf(steps[1].sent.at(-1))).toEqual(["add a cat", "add a dog"]);
		expect(queuedTexts()).toEqual([]);
		expect(sloppy.loading).toBe(true);

		await reply(steps[1], "a2");

		expect(steps).toHaveLength(2);
		expect(sloppy.loading).toBe(false);
	});

	it("hands them over as soon as the running tools finish, with what the tools returned", async () => {
		const tool = Promise.withResolvers<ToolOutcome>();
		runTool.mockReturnValueOnce(tool.promise);
		await settle(() => {
			steps[0].stream(...begin("a1"), readScript, ...end("tool-calls"));
			steps[0].close();
		});
		await settle(() => sloppy.send("add a cat"));

		expect(steps).toHaveLength(1);

		await settle(() => tool.resolve({ ok: true, output: "the script" }));

		expect(steps).toHaveLength(2);
		const [, answered, added] = steps[1].sent;
		expect(answered).toMatchObject({ id: "a1", role: "assistant" });
		expect(answered?.parts).toContainEqual(
			expect.objectContaining({
				state: "output-available",
				output: "the script",
			}),
		);
		expect(textsOf(added)).toEqual(["add a cat"]);
	});

	it("hands them over when the tools finish before the step's stream does", async () => {
		runTool.mockResolvedValueOnce({ ok: true, output: "the script" });
		await settle(() => steps[0].stream(...begin("a1"), readScript));
		await settle(() => sloppy.send("add a cat"));
		await settle(() => {
			steps[0].stream(...end("tool-calls"));
			steps[0].close();
		});

		expect(steps).toHaveLength(2);
		expect(steps[1].sent.map((message) => message.role)).toEqual([
			"user",
			"assistant",
			"user",
		]);
	});

	it("sends them right away when the user stops the turn", async () => {
		await settle(() => steps[0].stream(...begin("a1"), ...text("t1")));
		await settle(() => sloppy.send("add a cat"));
		await settle(() => sloppy.stop());

		expect(steps).toHaveLength(2);
		expect(steps[1].sent.flatMap(textsOf)).toEqual([
			"write a script",
			"ok boss",
			"add a cat",
		]);
		expect(sloppy.loading).toBe(true);

		await reply(steps[1], "a2");

		expect(sloppy.loading).toBe(false);
	});

	it("keeps them when the turn fails, and sends them with the next message", async () => {
		await settle(() => sloppy.send("add a cat"));
		await settle(() => steps[0].fail());

		expect(steps).toHaveLength(1);
		expect(sloppy.loading).toBe(false);
		expect(queuedTexts()).toEqual(["add a cat"]);

		await settle(() => sloppy.send("try again"));

		expect(textsOf(steps[1].sent.at(-1))).toEqual(["add a cat", "try again"]);
	});

	it("never sends one the user removed", async () => {
		await settle(() => sloppy.send("add a cat"));
		await settle(() => sloppy.unqueue(sloppy.queued[0]));
		await reply(steps[0], "a1");

		expect(steps).toHaveLength(1);
		expect(sloppy.loading).toBe(false);
	});
});

describe("generations that finish", () => {
	const generated = (id: string): ElementState => ({ id, state: "generated" });
	const finish = (id: string) =>
		settle(() => finishGeneration([generated(id)]));
	const recapsIn = (step: Step) =>
		step.sent
			.at(-1)
			?.parts.flatMap((part) =>
				part.type === "data-generation" ? [part.data] : [],
			);
	const spendRecapTurns = async () => {
		for (let turn = 0; turn < 10; turn++) {
			await reply(steps[turn], `a${turn}`);
			await finish(`e${turn}`);
		}
	};

	it("put Sloppy back to work when he is idle", async () => {
		await reply(steps[0], "a1");
		await finish("cat");

		expect(steps).toHaveLength(2);
		expect(recapsIn(steps[1])).toEqual([[generated("cat")]]);
		expect(sloppy.loading).toBe(true);
	});

	it("wait together while Sloppy works, out of the user's queue", async () => {
		await finish("cat");
		await finish("dog");
		expect(steps).toHaveLength(1);
		expect(sloppy.queued).toEqual([]);

		await reply(steps[0], "a1");

		expect(steps).toHaveLength(2);
		expect(recapsIn(steps[1])).toEqual([
			[generated("cat")],
			[generated("dog")],
		]);
	});

	it("wait for the user once they stop Sloppy", async () => {
		await finish("cat");
		await settle(() => sloppy.stop());
		await finish("dog");
		expect(steps).toHaveLength(1);
		expect(sloppy.loading).toBe(false);

		await settle(() => sloppy.send("carry on"));

		expect(steps).toHaveLength(2);
		expect(recapsIn(steps[1])).toHaveLength(2);
		expect(textsOf(steps[1].sent.at(-1))).toEqual(["carry on"]);
	});

	it("never start a turn once the project is closed", async () => {
		await finish("cat");
		await settle(() => root.unmount());
		await reply(steps[0], "a1");

		expect(steps).toHaveLength(1);
	});

	it("wait for the user once a turn fails", async () => {
		await settle(() => steps[0].fail());
		await finish("cat");

		expect(steps).toHaveLength(1);
	});

	it("put Sloppy to work only so many times before the user speaks", async () => {
		await spendRecapTurns();
		await reply(steps[10], "a10");
		await finish("late");
		expect(steps).toHaveLength(11);

		await settle(() => sloppy.send("carry on"));
		await reply(steps[11], "a11");
		await finish("cat");

		expect(steps).toHaveLength(13);
	});

	it("let the turn carry on without them once they have run out", async () => {
		runTool.mockResolvedValue({ ok: true, output: "the script" });
		await spendRecapTurns();
		await finish("late");
		await settle(() => {
			steps[10].stream(...begin("a10"), readScript, ...end("tool-calls"));
			steps[10].close();
		});

		expect(steps).toHaveLength(12);
		expect(steps[11].sent.at(-1)?.role).toBe("assistant");
	});
});
