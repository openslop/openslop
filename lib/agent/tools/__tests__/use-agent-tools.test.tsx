// @vitest-environment happy-dom

import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Transforms, type Editor } from "slate";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	asset,
	element,
	makeEditor,
	stored,
} from "@/lib/canvas/__tests__/_assets";
import { scene } from "@/lib/canvas/__tests__/_fixtures";
import { getCanvasElements } from "@/lib/canvas/assets";
import { requireElement } from "@/lib/canvas/editor-ops";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { getContentElements } from "@/lib/canvas/scenes";
import type { GeneratableElement } from "@/lib/canvas/types";
import { captionsNodeId } from "@/lib/captions/captions-job";
import { toCaption } from "@/lib/captions/word-captions";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import { buildNode } from "@/lib/generation/generation-graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { resultQueue } from "@/lib/project/__tests__/_canvas";
import { createProjectStore } from "@/lib/project/store";
import { mockGatewaySequence } from "@/lib/connectors/__tests__/_gateway-mock";
import { PREVIOUS_VISUAL } from "@/lib/connectors/video/start-frame";
import { account, providerKey } from "@/lib/user/__tests__/_account";
import { createAccountStore } from "@/lib/user/account-store";
import { useAgentTools } from "../use-agent-tools";

let editor: Editor;
let queue: GenerationQueue;
const store = createProjectStore();
const accountStore = createAccountStore({
	...account,
	providerKeys: [providerKey("cartesia")],
});

vi.mock("slate-react", () => ({ useSlateStatic: () => editor }));
vi.mock("@/lib/project/project-store-provider", () => ({
	useProjectStoreHandle: () => store,
}));
vi.mock("@/lib/user/account-store-provider", () => ({
	useAccountStoreHandle: () => accountStore,
}));
vi.mock("@/lib/project/project-provider", () => ({
	useProjectId: () => "project-1",
}));
vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => queue,
}));
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));
vi.mock("@/lib/generation/use-build-context", () => ({
	useBuildContext: () => () => buildCtx(getCanvasElements(editor.children)),
}));

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
type RunTool = ReturnType<typeof useAgentTools>;
let runTool: (call: Parameters<RunTool>[0]) => ReturnType<RunTool>;

function Probe() {
	const tools = useAgentTools();
	useEffect(() => {
		runTool = (call) => tools(call, async () => {});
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
		scene([
			element("video", "video", "A cat", { duration: "15" }),
			element("line", "speech", "The cat is on the mat."),
		]),
	]);
	queue = new GenerationQueue();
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

describe("duplicate_element", () => {
	const duplicate = (id: string) =>
		runTool({ toolName: "duplicate_element", input: { id } });

	it("puts a copy with the same text and result after the original", async () => {
		queue = resultQueue({ video: { videoUrl: "cat.mp4" } });
		act(() => root.render(<Probe />));

		const outcome = await duplicate("video");

		const [original, copy] = getContentElements(editor.children);
		expect(original.id).toBe("video");
		expect(outcome).toEqual({ ok: true, output: copy.id });
		expect(bodyText(copy.id)).toBe("A cat");
		expect(queue.getGeneration(copy.id)).toEqual(queue.getGeneration("video"));
	});

	it("needs the script read again before the next edit", async () => {
		await read();
		await duplicate("line");

		expect((await edit("Revised")).ok).toBe(false);
	});

	it("refuses an unknown id, and an asset, since each name has only one", async () => {
		const mia = asset("asset_avatar", { name: "Mia" });
		editor = makeEditor([mia, scene([element("photo", "image", "A cat")])]);
		act(() => root.render(<Probe />));

		for (const id of ["ghost", mia.id])
			expect(await duplicate(id)).toMatchObject({
				ok: false,
				errorText: expect.stringContaining(id),
			});
		expect(getCanvasElements(editor.children)).toHaveLength(2);
	});
});

describe("search_voices", () => {
	const HOSTED_VOICE = { provider: "openslop", model: "Sonic 3.6" } as const;
	const BYOK_VOICE = { provider: "cartesia", model: "Sonic 3.6" } as const;
	const SAILOR = { id: "v1", name: "Old Sailor", description: "Gravelly" };

	const search = async (name: string) => {
		const fetch = mockGatewaySequence([
			{
				payload: {
					voices: [{ ...SAILOR, previewUrl: "https://vendor/1.mp3" }],
				},
			},
		]);
		const outcome = await runTool({
			toolName: "search_voices",
			input: { name, query: "gravelly old sailor", gender: "masculine" },
		});
		const { searchParams } = new URL(
			String(fetch.mock.calls[0]?.[0]),
			"http://app",
		);
		return { outcome, params: Object.fromEntries(searchParams) };
	};

	beforeEach(() => {
		editor = makeEditor(
			[asset("asset_voice", { name: "Red", attrs: HOSTED_VOICE })],
			{ speech: BYOK_VOICE },
		);
		act(() => root.render(<Probe />));
	});

	it("searches the model the voice speaks on, leaving out the vendor's preview", async () => {
		const { outcome, params } = await search("Red");

		expect(outcome).toEqual({ ok: true, output: [SAILOR] });
		expect(params).toMatchObject({
			...HOSTED_VOICE,
			query: "gravelly old sailor",
			gender: "masculine",
		});
	});

	it("searches the project's default model for a voice not on the canvas yet", async () => {
		const { params } = await search("Wolf");

		expect(params).toMatchObject(BYOK_VOICE);
	});
});

it("puts the user's own file on an element, where Generate All leaves it", async () => {
	editor = makeEditor([scene([element("photo", "image", "A cat")])]);
	act(() => root.render(<Probe />));

	const outcome = await runTool({
		toolName: "set_element_result",
		input: { results: [{ id: "photo", url: stored("cat.png") }] },
	});

	expect(outcome).toEqual({ ok: true, output: "Set photo." });
	expect(queue.getVersion("photo")).toMatchObject({
		result: { imageUrl: stored("cat.png"), uploaded: true },
		pinned: true,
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

it("captions only the elements it is given", async () => {
	queue = resultQueue({
		video: { videoUrl: "cat.mp4" },
		line: { audioUrl: "line.mp3" },
	});
	act(() => root.render(<Probe />));

	await runTool({ toolName: "generate_captions", input: { ids: ["line"] } });

	expect(queue.getJob(captionsNodeId("line"))?.state).toBe("generating");
	expect(queue.getJob(captionsNodeId("video"))).toBeNull();
});

it("looks at the result an element on the canvas holds", async () => {
	const url = stored("cat.png");
	editor = makeEditor([scene([element("photo", "image", "A cat")])]);
	queue = resultQueue({ photo: { imageUrl: url } });
	act(() => root.render(<Probe />));

	expect(
		await runTool({ toolName: "view_result", input: { id: "photo" } }),
	).toMatchObject({ ok: true, output: { images: [{ url }] } });
});

it("reads where an asset's picture stands, not only the scenes' elements", async () => {
	const mia = asset("asset_avatar", { name: "Mia", text: "A girl" });
	editor = makeEditor([mia, scene([element("photo", "image", "A cat")])]);
	act(() => root.render(<Probe />));

	const outcome = await runTool({ toolName: "read_generation", input: {} });

	expect(outcome.ok && outcome.output).toContain(`- ${mia.id}: ungenerated`);
});

it("makes a model the project's default only when the user has its provider's key", async () => {
	const setDefault = (type: string, provider: string, model: string) =>
		runTool({
			toolName: "set_default_model",
			input: { type, provider, model },
		});

	expect((await setDefault("speech", "cartesia", "Sonic 3.6")).ok).toBe(true);
	expect((await setDefault("video", "runware", "Seedance 2.6")).ok).toBe(false);

	expect(store.getState().models).toEqual({
		speech: { provider: "cartesia", model: "Sonic 3.6" },
	});
});

describe("generate", () => {
	const generate = (ids?: string[]) =>
		runTool({ toolName: "generate", input: { ids } });

	it("starts everything missing in the scenes when no ids are named", async () => {
		expect(await generate()).toEqual({
			ok: true,
			output: { queued: ["video", "line"], skipped: [] },
		});
		expect(queue.getJob("video")).not.toBeNull();
		expect(queue.getJob("line")).not.toBeNull();
	});

	const generatedVideo = () =>
		queue.commitResult(
			buildNode(
				requireElement(editor, "video")[0] as GeneratableElement,
				buildCtx(getCanvasElements(editor.children)),
			),
			{ videoUrl: "cat.mp4", durationSec: 15 },
		);

	it("reads a result as stale once its element changes", async () => {
		generatedVideo();
		await read();
		await edit("A dog", "video");

		const outcome = await runTool({ toolName: "read_generation", input: {} });

		expect(outcome.ok && outcome.output).toContain("- video: stale");
		expect(outcome.ok && outcome.output).toContain("- line: ungenerated");
	});

	it("skips an element with no prompt", async () => {
		await read();
		await edit("", "video");

		expect(await generate()).toMatchObject({
			output: { queued: ["line"], skipped: ["video"] },
		});
		expect(queue.getJob("video")).toBeNull();
	});

	it("pays for nothing already up to date when no ids are named", async () => {
		generatedVideo();

		expect(await generate()).toEqual({
			ok: true,
			output: { queued: ["line"], skipped: [] },
		});
		expect(queue.getJob("video")).toBeNull();
	});

	it("generates a named element again even when it is up to date", async () => {
		generatedVideo();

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
			output: { queued: [], skipped: ["video"] },
		});
		expect(queue.getJob("video")).toBeNull();
	});
});

describe("cancel_generation", () => {
	const generate = () => runTool({ toolName: "generate", input: {} });
	const cancel = (ids?: string[]) =>
		runTool({ toolName: "cancel_generation", input: { ids } });

	it("cancels only the named jobs and reports ids that are not running", async () => {
		await generate();

		expect(await cancel(["video", "missing", "video"])).toEqual({
			ok: true,
			output: { cancelled: ["video"], notRunning: ["missing"] },
		});
		expect(queue.getJob("video")).toBeNull();
		expect(queue.getJob("line")).not.toBeNull();
	});

	it.each([{ ids: ["first"] }, { ids: ["first", "second"] }])(
		"reports a queued video that goes with the visual it opens on, cancelling $ids",
		async ({ ids }) => {
			editor = makeEditor([
				scene([
					element("first", "video", "A cat"),
					element("second", "video", "A dog", {
						startFrame: PREVIOUS_VISUAL,
					}),
				]),
			]);
			act(() => root.render(<Probe />));
			await generate();

			expect(await cancel(ids)).toEqual({
				ok: true,
				output: { cancelled: ["first", "second"], notRunning: [] },
			});
			expect(queue.isBusy()).toBe(false);
		},
	);

	it("cancels every active job when no ids are named", async () => {
		await generate();

		expect(await cancel()).toEqual({
			ok: true,
			output: { cancelled: ["video", "line"], notRunning: [] },
		});
		expect(queue.isBusy()).toBe(false);
	});
});
