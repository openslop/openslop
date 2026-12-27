import { describe, expect, it, vi } from "vitest";
import { createEditor, Transforms } from "slate";
import { withReact } from "slate-react";
import { withAssets } from "../editor/with-assets";
import { withScenes } from "../editor/with-scenes";
import { withFlatPaste } from "../editor/with-flat-paste";
import { withNodeId } from "../editor/with-node-id";
import { withOSMLClipboard } from "../editor/with-osml-clipboard";
import { withSoftBreak } from "../editor/with-soft-break";
import { findAsset } from "@/lib/canvas/assets";
import { getContentElements } from "@/lib/canvas/scenes";
import { content, scene, seedScene } from "./_fixtures";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import type { CanvasEditor, Scene } from "@/lib/canvas/types";

function fakeDataTransfer(initial: Record<string, string> = {}): DataTransfer {
	const store = { ...initial };
	return {
		getData: (format: string) => store[format] ?? "",
		setData: (format: string, value: string) => {
			store[format] = value;
		},
	} as unknown as DataTransfer;
}

function makeEditor(seed: Scene) {
	const base = withNodeId(
		withFlatPaste(withScenes(withAssets(withReact(createEditor())))),
	);
	// Slate's own setFragmentData needs a mounted DOM.
	base.setFragmentData = vi.fn();

	const editor = withOSMLClipboard(withSoftBreak(base));
	editor.defaultModels = () => ({});
	seedScene(editor, seed);

	return { editor };
}

const copy = (editor: CanvasEditor) => {
	const data = fakeDataTransfer();
	editor.setFragmentData(data, "copy");
	return data.getData("text/plain");
};

const paste = (editor: CanvasEditor, text: string) =>
	editor.insertTextData(fakeDataTransfer({ "text/plain": text }));

const elementOfType = (editor: CanvasEditor, type: string) =>
	getContentElements(editor.children).find((el) => el.type === type);

describe("withOSMLClipboard copy", () => {
	it("writes a whole-element selection as OSML, attributes included", () => {
		const { editor } = makeEditor(
			scene([
				{
					...content("speech", "c1", "Hi there"),
					generationAttributes: { name: "Lyra" },
				},
			]),
		);
		Transforms.select(editor, []);

		expect(copy(editor)).toBe(
			'--- Scene 1 ---\n<speech id="c1" name="Lyra">Hi there</speech>',
		);
	});

	it("leaves a partial selection inside one element as plain text", () => {
		const { editor } = makeEditor(
			scene([content("speech", "n1", "Hello world")]),
		);
		const path = [0, 0, 0];
		Transforms.select(editor, {
			anchor: { path, offset: 1 },
			focus: { path, offset: 4 },
		});

		expect(copy(editor)).toBe("");
	});

	it("leaves a caret in an empty element as plain text", () => {
		const { editor } = makeEditor(scene([content("speech", "n1")]));

		expect(copy(editor)).toBe("");
	});
});

describe("withOSMLClipboard paste", () => {
	it("rebuilds elements with their attributes in place of the empty element at the caret", () => {
		const { editor } = makeEditor(scene([content("speech", "n0")]));

		const handled = paste(
			editor,
			'<image id="i1">a sunset</image>\n<speech id="c1" name="Lyra">Hi there</speech>',
		);

		expect(handled).toBe(true);
		const image = elementOfType(editor, "image");
		expect(image && getElementBodyText(image)).toBe("a sunset");
		expect(elementOfType(editor, "speech")?.generationAttributes?.name).toBe(
			"Lyra",
		);
		expect(getContentElements(editor.children).map(({ type }) => type)).toEqual(
			["image", "speech"],
		);
	});

	it("keeps the assets a script carries", () => {
		const { editor } = makeEditor(scene([content("speech", "n0")]));

		paste(
			editor,
			'<asset_style id="style">noir</asset_style>\n--- Scene 1 ---\n<image id="i1">a sunset</image>',
		);

		const style = findAsset(editor.children, "asset_style");
		expect(style && getElementBodyText(style)).toBe("noir");
		expect(elementOfType(editor, "image")).toBeDefined();
	});

	it("puts a pasted element that names no model on the project's", () => {
		const pinned = { provider: "runware", model: "Seedream 5 Lite" } as const;
		const { editor } = makeEditor(scene([content("speech", "n0")]));
		editor.defaultModels = () => ({ image: pinned });

		paste(editor, "<image>a sunset</image>");

		expect(elementOfType(editor, "image")?.generationAttributes).toMatchObject(
			pinned,
		);
	});

	it("merges the first element's text into a non-empty element at the caret, as any paste does", () => {
		const { editor } = makeEditor(scene([content("speech", "n0", "start")]));

		paste(editor, '<image id="i1">a sunset</image>');

		const speech = elementOfType(editor, "speech");
		expect(speech && getElementBodyText(speech)).toBe("starta sunset");
	});

	it("strips scene markers instead of folding them into element text", () => {
		const { editor } = makeEditor(scene([content("speech", "n0")]));

		paste(
			editor,
			'--- Scene 1 ---\n<image id="i1">a sunset</image>\n--- Scene 2 ---\n<image id="i2">a river</image>',
		);

		expect(
			getContentElements(editor.children)
				.filter((el) => el.type === "image")
				.map(getElementBodyText),
		).toEqual(["a sunset", "a river"]);
	});

	it("mints fresh ids so pasted elements do not share generation state", () => {
		const { editor } = makeEditor(scene([content("speech", "n0")]));

		paste(editor, '<image id="i1">a sunset</image>');

		const image = elementOfType(editor, "image");
		expect(image).toBeDefined();
		expect(image?.id).not.toBe("i1");
	});

	it("leaves an empty clipboard unhandled and the selection untouched", () => {
		const { editor } = makeEditor(scene([content("speech", "n0", "start")]));
		const path = [0, 0, 0];
		const selection = {
			anchor: { path, offset: 0 },
			focus: { path, offset: 5 },
		};
		Transforms.select(editor, selection);

		expect(paste(editor, "")).toBe(false);

		const speech = elementOfType(editor, "speech");
		expect(speech && getElementBodyText(speech)).toBe("start");
		expect(editor.selection).toEqual(selection);
	});

	it("keeps multi-line plain text inside the current element", () => {
		const { editor } = makeEditor(scene([content("speech", "n0", "start")]));

		paste(editor, "line one\r\nline two\n<div>hello</div>");

		expect(getContentElements(editor.children).length).toBe(1);
		const speech = elementOfType(editor, "speech");
		expect(speech && getElementBodyText(speech)).toBe(
			"startline one\nline two\n<div>hello</div>",
		);
	});
});
