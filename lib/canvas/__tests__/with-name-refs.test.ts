import { describe, expect, it } from "vitest";
import { createEditor, Editor, Transforms } from "slate";
import { withReact } from "slate-react";
import {
	createNameRef,
	insertNameRef,
	mentionAt,
} from "@/lib/canvas/name-refs";
import { updateElementText } from "@/lib/canvas/editor-ops";
import { isNameRef } from "@/lib/canvas/guards";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { getContentElements } from "@/lib/canvas/scenes";
import type { CanvasEditor, ContentElement } from "@/lib/canvas/types";
import { withNameRefs } from "../editor/with-name-refs";
import { content, scene, seedScene } from "./_fixtures";

const editorWith = (element: ContentElement): CanvasEditor => {
	const editor = withNameRefs(withReact(createEditor()));
	editor.defaultModels = () => ({});
	seedScene(editor, scene([element]));
	return editor;
};

const only = (editor: CanvasEditor) => {
	const [element] = getContentElements(editor.children);
	if (!element) throw new Error("no element");
	return element;
};

const refNames = (editor: CanvasEditor) =>
	only(editor).children.flatMap((child) =>
		isNameRef(child) ? [child.name] : [],
	);

const mention = (editor: CanvasEditor) => {
	const found = mentionAt(editor);
	if (!found) throw new Error("no mention at the caret");
	return found;
};

describe("withNameRefs", () => {
	it("makes each {{Name}} in a visual's prompt a chip, keeping the prompt's text", () => {
		const prompt = "{{Red}} hands a basket to {{Granny}}";
		const editor = editorWith(content("image", "i", prompt));

		expect(refNames(editor)).toEqual(["Red", "Granny"]);
		expect(getElementBodyText(only(editor))).toBe(prompt);
	});

	it("leaves braces in speech as text", () => {
		const editor = editorWith(content("speech", "n", "Hi {{Red}}"));

		expect(refNames(editor)).toEqual([]);
	});

	it("names a character plainly in speech", () => {
		const editor = editorWith(content("speech", "n", "Hi !"));

		Transforms.insertNodes(editor, createNameRef("Red"), {
			at: { path: [0, 0, 0], offset: 3 },
		});

		expect(refNames(editor)).toEqual([]);
		expect(getElementBodyText(only(editor))).toBe("Hi Red!");
	});

	it("makes a chip only once a streamed name closes", () => {
		const editor = editorWith(content("video", "v", ""));

		updateElementText(editor, "v", "Shot 1: {{Re");
		expect(refNames(editor)).toEqual([]);

		updateElementText(editor, "v", "Shot 1: {{Red}} runs");
		expect(refNames(editor)).toEqual(["Red"]);
		expect(getElementBodyText(only(editor))).toBe("Shot 1: {{Red}} runs");
	});

	it("leaves the caret past a chip made at the end of the prompt", () => {
		const editor = editorWith(content("image", "i", "A field with "));
		Transforms.select(editor, Editor.end(editor, []));

		editor.insertText("{{Red}}");
		editor.insertText(" waving");

		expect(refNames(editor)).toEqual(["Red"]);
		expect(getElementBodyText(only(editor))).toBe(
			"A field with {{Red}} waving",
		);
	});

	it("keeps the chips when the prompt is rewritten as text", () => {
		const editor = editorWith(content("image", "i", "{{Red}} waves"));

		updateElementText(editor, "i", "{{Wolf}} waves back");

		expect(refNames(editor)).toEqual(["Wolf"]);
	});
});

describe("an @ mention", () => {
	it("swaps the typed @ for a chip and puts the caret past it", () => {
		const editor = editorWith(content("image", "i", "A field with @Gr"));

		insertNameRef(editor, mention(editor), "Granny");
		Transforms.insertText(editor, " smiling");

		expect(refNames(editor)).toEqual(["Granny"]);
		expect(getElementBodyText(only(editor))).toBe(
			"A field with {{Granny}} smiling",
		);
		expect(Editor.above(editor, { match: isNameRef })).toBeUndefined();
	});

	it.each([
		["A field with (@)", "A field with ({{Granny}})"],
		["@'s basket", "{{Granny}}'s basket"],
	])(
		"keeps the text after the caret next to the chip in %s",
		(prompt, text) => {
			const editor = editorWith(content("image", "i", prompt));
			Transforms.select(editor, {
				path: [0, 0, 0],
				offset: prompt.indexOf("@") + 1,
			});

			insertNameRef(editor, mention(editor), "Granny");

			expect(refNames(editor)).toEqual(["Granny"]);
			expect(getElementBodyText(only(editor))).toBe(text);
		},
	);
});
