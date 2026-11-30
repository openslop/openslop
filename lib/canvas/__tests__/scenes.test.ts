import { describe, expect, it } from "vitest";
import { createEditor, type Editor } from "slate";
import { ZERO_WIDTH_SPACE } from "../constants";
import type { ContentElement, CanvasBlock, Scene } from "../types";
import {
	isScriptEmpty,
	parentSceneId,
	previousVisual,
	sceneNumberHolding,
	sceneNumberOf,
	sceneVisuals,
} from "../scenes";
import { element } from "./_assets";

const scene = (id: string, children: ContentElement[] = []): Scene => ({
	id,
	type: "scene",
	children,
});

const speech = (id: string, body = ""): ContentElement => ({
	id,
	type: "speech",
	children: [
		{ id: `${id}-marker`, text: ZERO_WIDTH_SPACE },
		{ id: `${id}-body`, text: body },
	],
});

describe("isScriptEmpty", () => {
	it("treats a canvas with no scenes as empty", () => {
		expect(isScriptEmpty([])).toBe(true);
	});

	it("treats the normalized placeholder element as empty", () => {
		const nodes = [scene("s1", [speech("n1", "")])];
		expect(isScriptEmpty(nodes)).toBe(true);
	});

	it("treats whitespace-only text as empty", () => {
		const nodes = [scene("s1", [speech("n1", "  \n")])];
		expect(isScriptEmpty(nodes)).toBe(true);
	});

	it("sees authored text anywhere on the canvas", () => {
		const nodes = [
			scene("s1", [speech("n1", "")]),
			scene("s2", [speech("n2", "A story begins.")]),
		];
		expect(isScriptEmpty(nodes)).toBe(false);
	});
});

describe("sceneNumberOf", () => {
	it("returns 0 for an empty list", () => {
		expect(sceneNumberOf([], "anything")).toBe(0);
	});

	it("returns 0 when the id is not found", () => {
		expect(sceneNumberOf([scene("a"), scene("b")], "missing")).toBe(0);
	});

	it("returns the 1-based position of the matching scene", () => {
		expect(sceneNumberOf([scene("a"), scene("b"), scene("c")], "a")).toBe(1);
		expect(sceneNumberOf([scene("a"), scene("b"), scene("c")], "b")).toBe(2);
		expect(sceneNumberOf([scene("a"), scene("b"), scene("c")], "c")).toBe(3);
	});

	it("ignores non-scene siblings when counting", () => {
		const nodes = [speech("t1"), scene("a"), speech("t2"), scene("b")];
		expect(sceneNumberOf(nodes, "a")).toBe(1);
		expect(sceneNumberOf(nodes, "b")).toBe(2);
	});
});

describe("sceneNumberHolding", () => {
	it("numbers the scene holding the element, counting scenes only", () => {
		const nodes = [speech("asset"), scene("a"), scene("b", [speech("line")])];
		expect(sceneNumberHolding(nodes, "line")).toBe(2);
	});

	it("leaves an element outside every scene unnumbered", () => {
		const nodes = [speech("asset"), scene("a", [speech("line")])];
		expect(sceneNumberHolding(nodes, "asset")).toBeUndefined();
	});
});

describe("parentSceneId", () => {
	const editorWith = (children: CanvasBlock[]): Editor => {
		const editor = createEditor();
		editor.children = children;
		return editor;
	};

	it("returns the id of the scene holding the node", () => {
		const editor = editorWith([scene("s1"), scene("s2", [speech("n1")])]);
		expect(parentSceneId(editor, [1, 0])).toBe("s2");
	});

	it("throws when the parent is not a scene", () => {
		const editor = editorWith([scene("s1")]);
		expect(() => parentSceneId(editor, [0])).toThrow(/not inside a scene/);
	});
});

describe("previousVisual", () => {
	const elements = [
		element("a", "image"),
		element("n", "speech"),
		element("b", "video"),
		element("c", "video"),
	];

	it("skips speech to the visual before", () => {
		expect(previousVisual(elements, "b")?.id).toBe("a");
		expect(previousVisual(elements, "c")?.id).toBe("b");
	});

	it("is nothing for the first visual or an unknown id", () => {
		expect(previousVisual(elements, "a")).toBeUndefined();
		expect(previousVisual(elements, "zzz")).toBeUndefined();
	});
});

describe("sceneVisuals", () => {
	it("numbers each scene's foreground and skips scenes without one", () => {
		const nodes = [
			scene("s1", [speech("n1"), element("i1", "image")]),
			scene("s2", [speech("n2")]),
			scene("s3", [element("v1", "video")]),
		];
		expect(
			sceneVisuals(nodes).map(({ sceneNumber, visual }) => [
				sceneNumber,
				visual.id,
			]),
		).toEqual([
			[1, "i1"],
			[3, "v1"],
		]);
	});
});
