import { describe, expect, it } from "vitest";
import type { ContentElement, Scene } from "@/lib/canvas/types";
import { crossSceneTransfer, moveDraggedElement } from "../drag-ops";
import { element, makeEditor } from "./_assets";

const content = (id: string) => element(id, "speech");

function scene(id: string, children: ContentElement[]): Scene {
	return { id, type: "scene", children };
}

const layout = (editor: ReturnType<typeof makeEditor>) =>
	(editor.children as Scene[]).map((s) => [s.id, s.children.map((c) => c.id)]);

describe("moveDraggedElement", () => {
	it("reorders content within a scene", () => {
		const editor = makeEditor([scene("s1", [content("a"), content("b")])]);
		moveDraggedElement(editor, "b", "a");
		expect(layout(editor)).toEqual([["s1", ["b", "a"]]]);
	});

	it("appends content dropped onto another scene", () => {
		const editor = makeEditor([
			scene("s1", [content("a"), content("b")]),
			scene("s2", [content("c")]),
		]);
		moveDraggedElement(editor, "a", "s2");
		expect(layout(editor)).toEqual([
			["s1", ["b"]],
			["s2", ["c", "a"]],
		]);
	});

	it("moves content into the target's slot in another scene", () => {
		const editor = makeEditor([
			scene("s1", [content("a"), content("z")]),
			scene("s2", [content("b"), content("c")]),
		]);
		moveDraggedElement(editor, "a", "c");
		expect(layout(editor)).toEqual([
			["s1", ["z"]],
			["s2", ["b", "a", "c"]],
		]);
	});

	it("no-ops when content is dropped on its own scene", () => {
		const editor = makeEditor([
			scene("s1", [content("a"), content("b"), content("c")]),
		]);
		moveDraggedElement(editor, "a", "s1");
		expect(layout(editor)).toEqual([["s1", ["a", "b", "c"]]]);
	});

	it("no-ops when either id is missing", () => {
		const editor = makeEditor([scene("s1", [content("a")])]);
		moveDraggedElement(editor, "a", "gone");
		moveDraggedElement(editor, "gone", "a");
		expect(layout(editor)).toEqual([["s1", ["a"]]]);
	});
});

describe("crossSceneTransfer", () => {
	const twoScenes = () =>
		makeEditor([
			scene("s1", [content("a"), content("b")]),
			scene("s2", [content("c"), content("d")]),
		]);

	it("appends when content hovers another scene", () => {
		expect(crossSceneTransfer(twoScenes(), "a", "s2")).toEqual({
			sceneId: "s2",
			atIndex: 2,
		});
	});

	it("takes the slot of content hovered in another scene", () => {
		expect(crossSceneTransfer(twoScenes(), "a", "d")).toEqual({
			sceneId: "s2",
			atIndex: 1,
		});
	});

	it("reports nothing while reordering within a scene", () => {
		expect(crossSceneTransfer(twoScenes(), "a", "b")).toBeNull();
	});

	it("reports nothing when either id is gone", () => {
		expect(crossSceneTransfer(twoScenes(), "a", "gone")).toBeNull();
		expect(crossSceneTransfer(twoScenes(), "gone", "c")).toBeNull();
	});
});
