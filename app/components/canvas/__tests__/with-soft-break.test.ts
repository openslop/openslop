import { describe, expect, it } from "vitest";
import { createEditor, Editor, Node, Transforms } from "slate";
import { withReact } from "slate-react";
import { ZERO_WIDTH_SPACE } from "@/lib/canvas/constants";
import { withSoftBreak } from "../plugins/with-soft-break";
import { content, scene } from "./_fixtures";

describe("withSoftBreak", () => {
	it("keeps a soft break inside its element", () => {
		const editor = withSoftBreak(withReact(createEditor()));
		editor.children = [scene([content("speech", "n1", "hello")])];
		Transforms.select(editor, Editor.end(editor, [0]));

		editor.insertSoftBreak();

		expect(editor.children).toHaveLength(1);
		expect(Node.string(editor.children[0])).toBe(`hello\n${ZERO_WIDTH_SPACE}`);
	});

	it("pastes plain-text newlines inside its element", () => {
		const editor = withSoftBreak(withReact(createEditor()));
		editor.children = [scene([content("speech", "n1", "hello")])];
		Transforms.select(editor, Editor.end(editor, [0]));
		const data = {
			getData: (format: string) => (format === "text/plain" ? "a\r\nb\rc" : ""),
		} as unknown as DataTransfer;

		editor.insertTextData(data);

		expect(editor.children).toHaveLength(1);
		expect(Node.string(editor.children[0])).toBe("helloa\nb\nc");
	});
});
