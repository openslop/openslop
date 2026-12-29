import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Descendant } from "slate";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import type { ContentElement } from "@/lib/canvas/types";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";

// Real useCallback semantics: the value survives only while its deps are
// identical, which is the whole subject of these tests.
let last: { deps: unknown[]; value: unknown } | undefined;
vi.mock("react", () => ({
	useCallback: <T>(fn: T, deps: unknown[]) => {
		if (!last?.deps.every((dep, i) => Object.is(dep, deps[i])))
			last = { deps, value: fn };
		return last.value as T;
	},
}));

// One editor per test, as in Slate: a document edit swaps only `children`.
const editor = { children: [] as Descendant[] };
vi.mock("slate-react", () => ({ useSlateStatic: () => editor }));

let store: ProjectStore;
vi.mock("@/lib/project/project-store-provider", () => ({
	useProjectStoreHandle: () => store,
}));
vi.mock("@/lib/project/project-provider", () => ({
	useProjectId: () => "project-1",
}));

const { useBuildContext } = await import("../use-build-context");

const video = (id: string, text: string) => content("video", id, text);

/** A document is a new array for every edit, as Slate hands it back. */
const document = (...elements: ContentElement[]): Descendant[] => [
	scene(elements),
];

beforeEach(() => {
	last = undefined;
	store = createProjectStore();
});

describe("useBuildContext", () => {
	it("keeps its identity while the document is edited", () => {
		editor.children = document(video("vid-1", "shot one"));
		const before = useBuildContext();

		editor.children = document(video("vid-1", "shot one, rewritten"));

		expect(useBuildContext()).toBe(before);
	});

	it("reads the canvas when called, not when rendered", () => {
		editor.children = document(video("vid-1", "shot one"));
		const context = useBuildContext();

		editor.children = document(video("vid-1", "shot one, rewritten"));

		expect(context().canvas[0]?.children[0]).toMatchObject({
			text: "shot one, rewritten",
		});
	});

	it("keeps its identity while the settings change", () => {
		const before = useBuildContext();

		store.getState().updateVideoSettings({ aspectRatio: "9:16" });

		expect(useBuildContext()).toBe(before);
	});

	it("reads the settings when called, not when rendered", () => {
		const context = useBuildContext();

		store.getState().updateVideoSettings({ aspectRatio: "9:16" });

		expect(context().settings.aspectRatio).toBe("9:16");
	});

	it("books what it builds to the open project", () => {
		expect(useBuildContext()().projectId).toBe("project-1");
	});

	it("reads every element of the document, assets first", () => {
		const style = createCanvasElement("asset_style", { text: "noir" });
		editor.children = [style, ...document(video("vid-1", "shot one"))];

		const { canvas } = useBuildContext()();

		expect(canvas.map(({ id }) => id)).toEqual([style.id, "vid-1"]);
	});
});
