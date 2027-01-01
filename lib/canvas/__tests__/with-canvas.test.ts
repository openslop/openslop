import { describe, expect, it } from "vitest";
import { Editor, Transforms } from "slate";
import { withHistory } from "slate-history";
import { applyScriptToEditor } from "@/lib/project/apply-script";
import { ZERO_WIDTH_SPACE } from "../constants";
import { withCanvas } from "../editor/with-canvas";
import { flatAttributes } from "../element-attributes";
import { isNameRef } from "../guards";
import { getElementText, serializeOSMLWithScenes } from "../osml-serializer";
import { getContentElements } from "../scenes";
import type { CanvasEditor } from "../types";
import { element, makeEditor } from "./_assets";
import { content, shape } from "./_fixtures";

const open = (script: string) => {
	const editor = withCanvas(withHistory(makeEditor()));
	applyScriptToEditor(editor, script);
	return editor;
};

const paste = (editor: CanvasEditor, text: string) =>
	editor.insertTextData({ getData: () => text } as unknown as DataTransfer);

describe("withCanvas", () => {
	it("turns a pasted script into elements, one visual to a scene", () => {
		const editor = open("<speech>Hi</speech>");
		Transforms.select(editor, Editor.end(editor, []));

		paste(
			editor,
			"<speech> there</speech><image>a fox</image><video>a river</video>",
		);

		expect(shape(editor)).toEqual([["speech", "image"], ["video"]]);
	});

	it("gives the two halves of a line split by a paste ids of their own", () => {
		const editor = open("<speech>Hello there</speech>");
		Transforms.select(editor, { path: [0, 0, 0], offset: 6 });

		paste(
			editor,
			"<speech>one</speech><image>a fox</image><speech>two</speech>",
		);

		const ids = getContentElements(editor.children).map(({ id }) => id);
		expect(ids).toHaveLength(3);
		expect(new Set(ids).size).toBe(3);
	});

	it("drops a picture from outside our store when an element is pasted", () => {
		const editor = open("<speech>Hi</speech>");
		Transforms.select(editor, Editor.end(editor, []));

		editor.insertFragment([
			content("speech"),
			element("video", "video", "", {
				startFrame: "https://attacker.example/x.png",
			}),
		]);

		const [, video] = getContentElements(editor.children);
		expect(flatAttributes(video)).toMatchObject({
			startFrame: "none",
		});
	});

	it("shows a {{Name}} in a visual's prompt as a chip", () => {
		const editor = open("<image>{{Red}} in the woods</image>");

		const [image] = getContentElements(editor.children);
		expect(image.children.filter(isNameRef)).toMatchObject([{ name: "Red" }]);
	});

	it("pastes and reopens a prompt with hundreds of {{Name}}s", () => {
		const editor = open("<image>a fox</image>");
		Transforms.select(editor, Editor.end(editor, []));

		paste(editor, `<image>${"{{Red}} and ".repeat(300)}</image>`);

		const reopened = open(serializeOSMLWithScenes(editor.children));
		const images = getContentElements(reopened.children);
		expect(
			images.flatMap(({ children }) => children.filter(isNameRef)),
		).toHaveLength(300);
	});

	it("keeps a soft break inside its element", () => {
		const editor = open("<speech>hello</speech>");
		Transforms.select(editor, Editor.end(editor, []));

		editor.insertSoftBreak();
		editor.insertText("world");

		expect(getContentElements(editor.children).map(getElementText)).toEqual([
			`${ZERO_WIDTH_SPACE}hello\n${ZERO_WIDTH_SPACE}world`,
		]);
	});

	it("keeps the project's assets on backspace at the start of the script", () => {
		const editor = open("<asset_style>noir</asset_style><speech>Hi</speech>");
		Transforms.select(editor, Editor.start(editor, [1]));

		editor.deleteBackward("character");

		expect(shape(editor)).toEqual([["!asset_style"], ["speech"]]);
	});
});
