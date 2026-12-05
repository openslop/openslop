import { describe, expect, it } from "vitest";
import type { ContentElement, Scene } from "@/lib/canvas/types";
import { moveDraggedElement } from "../drag-ops";
import { element, makeEditor } from "./_assets";

const content = (id: string) => element(id, "speech");

function scene(id: string, children: ContentElement[]): Scene {
	return { id, type: "scene", children };
}

const layout = (editor: ReturnType<typeof makeEditor>) =>
	(editor.children as Scene[]).map((s) => [s.id, s.children.map((c) => c.id)]);

const twoScenes = () =>
	makeEditor([
		scene("s1", [content("a"), content("b")]),
		scene("s2", [content("c"), content("d")]),
	]);

describe("moveDraggedElement", () => {
	it("takes the hovered card's slot within a scene, either way", () => {
		const down = makeEditor([scene("s1", [content("a"), content("b")])]);
		moveDraggedElement(down, "a", "b");
		expect(layout(down)).toEqual([["s1", ["b", "a"]]]);

		const up = makeEditor([scene("s1", [content("a"), content("b")])]);
		moveDraggedElement(up, "b", "a");
		expect(layout(up)).toEqual([["s1", ["b", "a"]]]);
	});

	it("lands after the hovered card when dragged down into another scene", () => {
		const editor = twoScenes();
		moveDraggedElement(editor, "a", "c");
		expect(layout(editor)).toEqual([
			["s1", ["b"]],
			["s2", ["c", "a", "d"]],
		]);
	});

	it("lands before the hovered card when dragged up into another scene", () => {
		const editor = twoScenes();
		moveDraggedElement(editor, "d", "b");
		expect(layout(editor)).toEqual([
			["s1", ["a", "d", "b"]],
			["s2", ["c"]],
		]);
	});

	it("no-ops when either id is missing", () => {
		const editor = makeEditor([scene("s1", [content("a")])]);
		moveDraggedElement(editor, "a", "gone");
		moveDraggedElement(editor, "gone", "a");
		expect(layout(editor)).toEqual([["s1", ["a"]]]);
	});
});
