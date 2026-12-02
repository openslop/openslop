import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEditor } from "slate";
import { element } from "@/lib/canvas/__tests__/_assets";
import { getCanvasElements } from "@/lib/canvas/assets";
import { SCENE_TYPE } from "@/lib/canvas/types";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { buildNodes } from "../generation-graph";
import { GenerationQueue } from "../queue";
import { buildCtx } from "./_context";

vi.mock("react", () => ({
	useCallback: <T>(fn: T) => fn,
	useEffect: (effect: () => void) => effect(),
}));

const editor = createEditor();
editor.defaultModels = () => ({});
vi.mock("slate-react", () => ({ useSlateStatic: () => editor }));

let store: ProjectStore;
vi.mock("@/lib/project/project-store-provider", () => ({
	useProjectStoreHandle: () => store,
}));

// No image capacity, so every queued node stays queued.
let queue: GenerationQueue;
vi.mock("../generation-queue-provider", () => ({
	useGenerationQueue: () => queue,
}));
vi.mock("../use-build-context", () => ({
	useBuildContext: () => () => buildCtx(getCanvasElements(editor.children)),
}));

const { useAutoGenerate, useRequeueStaleResults } =
	await import("../use-auto-generate");

const status = (id: string) => queue.getElementSnapshot(id).status;

beforeEach(() => {
	store = createProjectStore();
	queue = new GenerationQueue({ limits: { image: 0 } });
	editor.children = [
		{
			id: "s1",
			type: SCENE_TYPE,
			children: [
				element("a", "image", "a cat"),
				element("b", "image", "a dog"),
			],
		},
	];
});

describe("useAutoGenerate", () => {
	it("does nothing while YOLO mode is off", () => {
		useAutoGenerate()();

		expect([status("a"), status("b")]).toEqual(["idle", "idle"]);
	});

	it("in YOLO mode, generates just the elements named", () => {
		store.getState().setYoloMode(true);

		useAutoGenerate()(["b"]);

		expect([status("a"), status("b")]).toEqual(["idle", "queued"]);
	});

	it("in YOLO mode, generates everything in the scenes when none are named", () => {
		store.getState().setYoloMode(true);

		useAutoGenerate()();

		expect([status("a"), status("b")]).toEqual(["queued", "queued"]);
	});
});

describe("useRequeueStaleResults", () => {
	const land = async (text: string) => {
		const elements = [element("a", "image", text)];
		const [node] = buildNodes(elements, buildCtx(elements));
		if (!node) throw new Error("no node built");
		queue.commitResult(node, { imageUrl: "https://a.png", durationSec: 0 });
		await Promise.resolve();
	};

	it("in YOLO mode, queues a result again that lands out of date", async () => {
		store.getState().setYoloMode(true);
		useRequeueStaleResults();

		await land("a kitten");

		expect(status("a")).toBe("queued");
	});

	it("leaves a result that lands current", async () => {
		store.getState().setYoloMode(true);
		useRequeueStaleResults();

		await land("a cat");

		expect(status("a")).toBe("idle");
	});

	it("leaves a stale result alone while YOLO mode is off", async () => {
		useRequeueStaleResults();

		await land("a kitten");

		expect(status("a")).toBe("idle");
	});
});
