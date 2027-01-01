// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	createUIMessageStreamResponse,
	type FinishReason,
	type UIMessageChunk,
} from "ai";
import { toast } from "sonner";
import type { Editor } from "slate";
import type { SloppyMessage } from "@/lib/agent/types";
import type { ToolOutcome } from "@/lib/agent/tools/registry";
import { makeEditor } from "@/lib/canvas/__tests__/_assets";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { withScenes } from "@/lib/canvas/editor/with-scenes";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { getContentElements } from "@/lib/canvas/scenes";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, ProjectDataSchema } from "@/lib/project/store";
import { SloppyProvider, useSloppy } from "../sloppy-provider";

const { runTool, textModel, fetchOrThrow } = vi.hoisted(() => ({
	runTool: vi.fn(),
	textModel: vi.fn(),
	fetchOrThrow: vi.fn(),
}));

vi.mock("@/lib/clients/http", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/clients/http")>()),
	fetchOrThrow,
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
vi.mock("@/lib/project/project-provider", () => ({
	useProjectId: () => "project-1",
	useInitialConversation: () => ({ id: "c1", messages: [] }),
}));
vi.mock("@/lib/agent/tools/use-agent-tools", () => ({
	useAgentTools: () => runTool,
}));
let editor: Editor;
vi.mock("slate-react", () => ({ useSlateStatic: () => editor }));
vi.mock("@/lib/connectors/use-default-models", () => ({
	useDefaultModels: () => ({ text: textModel() }),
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

const end = (finishReason: FinishReason): UIMessageChunk[] => [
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

const requests = () =>
	fetchOrThrow.mock.calls.map(([url, init]) => [url, JSON.parse(init.body)]);

const queuedTexts = () => sloppy.queued.map((message) => message.text);

beforeEach(async () => {
	steps = [];
	editor = withScenes(makeEditor([scene([content("speech", "old", "Old")])]));
	textModel.mockReturnValue({ provider: "openai", model: "test" });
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
			<ProjectStoreProvider
				store={createProjectStore(ProjectDataSchema.parse({ effort: "high" }))}
			>
				<SloppyProvider>
					<Probe onRender={(control) => (sloppy = control)} />
				</SloppyProvider>
			</ProjectStoreProvider>,
		),
	);
	await settle(() => sloppy.send("write a script"));
});

afterEach(() => act(() => root.unmount()));

it("writes the script onto the canvas while Sloppy is still writing it", async () => {
	await settle(() =>
		steps[0].stream(
			...begin("a1"),
			{
				type: "tool-input-start",
				toolCallId: "write-1",
				toolName: "write_script",
			},
			{
				type: "tool-input-delta",
				toolCallId: "write-1",
				inputTextDelta: '{"osml":"<speech>A cat learns to surf</speech><image>',
			},
		),
	);

	await vi.waitFor(() =>
		expect(getContentElements(editor.children).map(getElementBodyText)).toEqual(
			["A cat learns to surf"],
		),
	);
});

it("says why when a turn fails", async () => {
	await reply(steps[0], "a1");
	fetchOrThrow.mockRejectedValueOnce(new Error("Your balance is empty"));

	await settle(() => sloppy.send("add a cat"));

	expect(toast.error).toHaveBeenCalledExactlyOnceWith(
		expect.stringContaining("Your balance is empty"),
		expect.anything(),
	);
	expect(sloppy.loading).toBe(false);
});

it.each<FinishReason>(["content-filter", "length"])(
	"says so, and goes no further, when the model ends a turn early with %s",
	async (finishReason) => {
		runTool.mockResolvedValueOnce({ ok: true, output: "the script" });

		await settle(() => {
			steps[0].stream(...begin("a1"), readScript, ...end(finishReason));
			steps[0].close();
		});

		expect(toast.error).toHaveBeenCalledOnce();
		expect(sloppy.loading).toBe(false);
		expect(steps).toHaveLength(1);
	},
);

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

it("carries on with what a tool returned, without another message", async () => {
	runTool.mockResolvedValueOnce({ ok: true, output: "the script" });
	await settle(() => {
		steps[0].stream(...begin("a1"), readScript, ...end("tool-calls"));
		steps[0].close();
	});

	expect(steps).toHaveLength(2);
	expect(steps[1].sent.at(-1)?.parts).toContainEqual(
		expect.objectContaining({
			state: "output-available",
			output: "the script",
		}),
	);
	expect(sloppy.loading).toBe(true);
});

it("tells Sloppy why a tool failed", async () => {
	runTool.mockResolvedValueOnce({ ok: false, errorText: "no element n1" });
	await settle(() => {
		steps[0].stream(...begin("a1"), readScript, ...end("tool-calls"));
		steps[0].close();
	});

	expect(steps[1]?.sent.at(-1)?.parts).toContainEqual(
		expect.objectContaining({
			state: "output-error",
			errorText: "no element n1",
		}),
	);
});

it("runs a turn at the effort the project picked", () => {
	expect(requests()).toMatchObject([
		["/api/third-party/agent", { effort: "high" }],
	]);
});

it("finishes a turn on the model it began with, and starts the next on the one picked since", async () => {
	runTool.mockResolvedValueOnce({ ok: true, output: "the script" });
	textModel.mockReturnValue({ provider: "openslop", model: "newer" });
	await settle(() => {
		steps[0].stream(...begin("a1"), readScript, ...end("tool-calls"));
		steps[0].close();
	});
	await reply(steps[1], "a2");
	await settle(() => sloppy.send("add a cat"));

	expect(requests()).toMatchObject([
		["/api/third-party/agent", { projectId: "project-1", model: "test" }],
		["/api/third-party/agent", { projectId: "project-1", model: "test" }],
		["/api/v1/agent", { projectId: "project-1", model: "newer" }],
	]);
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

	it("cuts a tool's wait short, whether they come during it or before", async () => {
		runTool.mockImplementation(async (_call, interrupted) => {
			await interrupted();
			return { ok: true, output: "still generating" };
		});
		const wait = (step: Step, id: string) =>
			settle(() => {
				step.stream(...begin(id), readScript, ...end("tool-calls"));
				step.close();
			});

		await wait(steps[0], "a1");
		expect(steps).toHaveLength(1);
		await settle(() => sloppy.send("add a cat"));
		expect(textsOf(steps[1].sent.at(-1))).toEqual(["add a cat"]);

		await settle(() => sloppy.send("add a dog"));
		await wait(steps[1], "a2");
		expect(textsOf(steps[2].sent.at(-1))).toEqual(["add a dog"]);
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

	it("leaves what a failed turn kept behind when a new chat starts", async () => {
		await settle(() => sloppy.send("add a cat"));
		await settle(() => steps[0].fail());
		await settle(() => sloppy.newConversation());

		expect(queuedTexts()).toEqual([]);

		await settle(() => sloppy.send("write another"));

		expect(steps[1].sent.map(textsOf)).toEqual([["write another"]]);
	});

	it("never sends one the user removed", async () => {
		await settle(() => sloppy.send("add a cat"));
		await settle(() => sloppy.unqueue(sloppy.queued[0]));
		await reply(steps[0], "a1");

		expect(steps).toHaveLength(1);
		expect(sloppy.loading).toBe(false);
	});
});
