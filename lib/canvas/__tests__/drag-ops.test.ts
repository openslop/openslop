import { describe, expect, it } from "vitest";
import type { Scene } from "@/lib/canvas/types";
import { crossSceneTransfer, moveDraggedElement } from "../drag-ops";
import { element, makeEditor } from "./_assets";
import { scene } from "./_fixtures";

const content = (id: string) => element(id, "speech");

const layout = (editor: ReturnType<typeof makeEditor>) =>
	(editor.children as Scene[]).map((s) => [s.id, s.children.map((c) => c.id)]);

describe("moveDraggedElement", () => {
	it("reorders content within a scene", () => {
		const editor = makeEditor([scene([content("a"), content("b")], "s1")]);
		moveDraggedElement(editor, "b", "a");
		expect(layout(editor)).toEqual([["s1", ["b", "a"]]]);
	});

	it("appends content dropped onto another scene", () => {
		const editor = makeEditor([
			scene([content("a"), content("b")], "s1"),
			scene([content("c")], "s2"),
		]);
		moveDraggedElement(editor, "a", "s2");
		expect(layout(editor)).toEqual([
			["s1", ["b"]],
			["s2", ["c", "a"]],
		]);
	});

	it("moves content into the target's slot in another scene", () => {
		const editor = makeEditor([
			scene([content("a"), content("z")], "s1"),
			scene([content("b"), content("c")], "s2"),
		]);
		moveDraggedElement(editor, "a", "c");
		expect(layout(editor)).toEqual([
			["s1", ["z"]],
			["s2", ["b", "a", "c"]],
		]);
	});

	it("no-ops when content is dropped on its own scene", () => {
		const editor = makeEditor([
			scene([content("a"), content("b"), content("c")], "s1"),
		]);
		moveDraggedElement(editor, "a", "s1");
		expect(layout(editor)).toEqual([["s1", ["a", "b", "c"]]]);
	});

	it("no-ops when either id is missing", () => {
		const editor = makeEditor([scene([content("a")], "s1")]);
		moveDraggedElement(editor, "a", "gone");
		moveDraggedElement(editor, "gone", "a");
		expect(layout(editor)).toEqual([["s1", ["a"]]]);
	});
});

describe("crossSceneTransfer", () => {
	const twoScenes = () =>
		makeEditor([
			scene([content("a"), content("b")], "s1"),
			scene([content("c"), content("d")], "s2"),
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
