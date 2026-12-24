// @vitest-environment happy-dom

import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Transforms, type Editor } from "slate";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { element, makeEditor } from "@/lib/canvas/__tests__/_assets";
import { getCanvasElements } from "@/lib/canvas/assets";
import { requireElement } from "@/lib/canvas/editor-ops";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { captionsNodeId } from "@/lib/captions/captions-job";
import { toCaption } from "@/lib/captions/word-captions";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import type { GenerationNode } from "@/lib/generation/graph";
import { GenerationQueue } from "@/lib/generation/queue";
import type { AssetResult } from "@/lib/connectors/types";
import { resultQueue } from "@/lib/project/__tests__/_canvas";
import { createProjectStore } from "@/lib/project/store";
import { useAgentTools } from "../use-agent-tools";

let editor: Editor;
const onGenerationSettled = vi.fn();
const finishJob = new Map<string, (result: AssetResult) => void>();
let queue: GenerationQueue;
const store = createProjectStore();

vi.mock("slate-react", () => ({ useSlateStatic: () => editor }));
vi.mock("@/lib/project/project-store-provider", () => ({
	useProjectStoreHandle: () => store,
}));
vi.mock("@/lib/user/account-store-provider", () => ({
	useAccountStoreHandle: () => ({ getState: () => ({ models: {} }) }),
}));
vi.mock("@/lib/project/project-provider", () => ({
	useProjectId: () => "project-1",
}));
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => queue,
}));
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: ({ id }: GenerationNode) =>
		new Promise((resolve) => finishJob.set(id, resolve)),
}));
vi.mock("@/lib/generation/use-build-context", () => ({
	useBuildContext: () => () => buildCtx(getCanvasElements(editor.children)),
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
let runTool: ReturnType<typeof useAgentTools>;

function Probe() {
	const tools = useAgentTools(onGenerationSettled);
	useEffect(() => {
		runTool = tools;
	}, [tools]);
	return null;
}

const read = () => runTool({ toolName: "read_script", input: {} });
const edit = (text: string, id = "line") =>
	runTool({
		toolName: "edit_script",
		input: { ops: [{ op: "set", id, text }] },
	});
const handEdit = () =>
	Transforms.insertText(editor, "Hand edited. ", {
		at: { path: [0, 1, 0], offset: 0 },
	});
const bodyText = (id = "line") =>
	getElementBodyText(requireElement(editor, id)[0]);

beforeEach(() => {
	editor = makeEditor([
		{
			type: "scene",
			id: "scene-1",
			children: [
				element("video", "video", "A cat", { duration: "15" }),
				element("line", "speech", "The cat is on the mat."),
			],
		},
	]);
	queue = new GenerationQueue();
	onGenerationSettled.mockReset();
	root = createRoot(container);
	act(() => root.render(<Probe />));
});

afterEach(() => {
	act(() => root.unmount());
	container.replaceChildren();
});

describe("edit_script read guard", () => {
	it("edits the canvas as last read", async () => {
		await read();

		expect((await edit("Revised")).ok).toBe(true);
		expect(bodyText()).toBe("Revised");
	});

	it("names what it inserts, so it can edit that next without reading", async () => {
		await read();
		const inserted = await runTool({
			toolName: "edit_script",
			input: {
				ops: [
					{
						op: "insert",
						anchor_id: "line",
						elements: [{ type: "speech", text: "A dog barks." }],
					},
				],
			},
		});
		const id = String(inserted.ok && inserted.output).match(
			/Inserted (\S+?),/,
		)?.[1];

		expect(id).toBeDefined();
		expect((await edit("A dog howls.", String(id))).ok).toBe(true);
		expect(bodyText(String(id))).toBe("A dog howls.");
	});

	it("refuses an edit before any read", async () => {
		expect((await edit("Unseen")).ok).toBe(false);
		expect(bodyText()).toBe("The cat is on the mat.");
	});

	it("refuses an edit after the user changes the canvas", async () => {
		await read();
		handEdit();

		expect((await edit("Overwritten")).ok).toBe(false);
		expect(bodyText()).toBe("Hand edited. The cat is on the mat.");
	});

	it("keeps its read current through its own edits", async () => {
		await read();
		await edit("First");

		expect((await edit("Second")).ok).toBe(true);
		expect(bodyText()).toBe("Second");
	});

	it("refuses an edit after the user changes what it edited", async () => {
		await read();
		await edit("First");
		handEdit();

		expect((await edit("Overwritten")).ok).toBe(false);
	});

	it("refuses an edit after the user changes the canvas, even once durations were fitted", async () => {
		await read();
		handEdit();
		await runTool({ toolName: "fit_durations", input: {} });

		expect((await edit("Overwritten")).ok).toBe(false);
		expect(bodyText()).toBe("Hand edited. The cat is on the mat.");
	});
});

it("captions only what has no captions yet when no ids are named", async () => {
	const captions = [toCaption("meow", 0, 1)];
	queue = resultQueue({
		video: {
			videoUrl: "cat.mp4",
			textTimestamps: captions,
			originalTextTimestamps: captions,
		},
		line: { audioUrl: "line.mp3" },
	});
	act(() => root.render(<Probe />));

	await runTool({ toolName: "generate_captions", input: {} });

	expect(queue.getJob(captionsNodeId("line"))?.state).toBe("generating");
	expect(queue.getJob(captionsNodeId("video"))).toBeNull();
});

describe("generate", () => {
	const generate = (ids?: string[]) =>
		runTool({ toolName: "generate", input: { ids } });
	const cancel = (id: string) => act(async () => queue.cancel(id));
	const finish = (id: string) =>
		act(async () => finishJob.get(id)?.({ durationSec: 1 }));

	it("starts everything missing in the scenes when no ids are named", async () => {
		expect(await generate()).toEqual({
			ok: true,
			output: "Generating video, line.",
		});
		expect(queue.getJob("video")).not.toBeNull();
		expect(queue.getJob("line")).not.toBeNull();
	});

	it("generates a named element again even when it has a result", async () => {
		queue = resultQueue({ video: { videoUrl: "cat.mp4" } });
		act(() => root.render(<Probe />));

		await generate(["video"]);

		expect(queue.getJob("video")).not.toBeNull();
		expect(queue.getJob("line")).toBeNull();
	});

	it("refuses an id that is not on the canvas", async () => {
		expect((await generate(["ghost"])).ok).toBe(false);
	});

	it("leaves the user's own file alone", async () => {
		queue = resultQueue({ video: { videoUrl: "cat.mp4", uploaded: true } });
		act(() => root.render(<Probe />));

		expect(await generate(["video"])).toEqual({
			ok: true,
			output: "Nothing to generate.\nSkipped video: it is the user's own file.",
		});
		expect(queue.getJob("video")).toBeNull();
	});

	it("tells how the elements of one call ended, once all of them have", async () => {
		await generate();
		await finish("video");
		expect(onGenerationSettled).not.toHaveBeenCalled();

		await finish("line");

		expect(onGenerationSettled).toHaveBeenCalledExactlyOnceWith([
			{ id: "video", state: "generated" },
			{ id: "line", state: "generated" },
		]);
	});

	it("leaves out what the user cancelled or deleted", async () => {
		await generate();
		await cancel("line");
		Transforms.removeNodes(editor, { at: requireElement(editor, "video")[1] });
		await finish("video");

		expect(onGenerationSettled).not.toHaveBeenCalled();
	});
});
