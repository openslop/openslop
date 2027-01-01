import { describe, expect, it } from "vitest";
import { Transforms, Element, Editor } from "slate";
import { HistoryEditor, withHistory } from "slate-history";
import { withReact } from "slate-react";
import { withNodeId } from "../editor/with-node-id";
import { makeEditor } from "./_assets";
import { content } from "./_fixtures";

const nodeIdEditor = () =>
	withNodeId(withReact(makeEditor([content("speech", "root", "Hello")])));

describe("withNodeId", () => {
	describe("insert_node", () => {
		it("gives an inserted element, and each element inside it, an id of its own", () => {
			const editor = nodeIdEditor();
			const node = {
				type: "scene",
				children: [{ type: "image", children: [{ text: "test" }] }],
			} as unknown as Element;

			Transforms.insertNodes(editor, node, { at: [1] });

			const inserted = editor.children[1] as Element;
			const [child] = inserted.children as Element[];
			expect(inserted.id).toBeTruthy();
			expect(child.id).toBeTruthy();
			expect(child.id).not.toBe(inserted.id);
		});

		it("preserves an existing ID", () => {
			const editor = nodeIdEditor();
			const node = {
				id: "keep-me",
				type: "speech" as const,
				children: [{ id: "ct", text: "line" }],
			} as Element;

			Transforms.insertNodes(editor, node, { at: [1] });

			const inserted = editor.children[1] as Element;
			expect(inserted.id).toBe("keep-me");
		});
	});

	describe("undo and redo", () => {
		function historyEditor() {
			const editor = makeEditor([
				content("speech", "a", "one"),
				content("speech", "b", "two"),
			]);
			return withNodeId(withHistory(withReact(editor)));
		}
		const ids = (editor: Editor) => editor.children.map((node) => node.id);

		it("brings a merged element back with its own id", () => {
			const editor = historyEditor();
			Transforms.mergeNodes(editor, { at: [1] });
			expect(ids(editor)).toEqual(["a"]);

			HistoryEditor.undo(editor);

			expect(ids(editor)).toEqual(["a", "b"]);
		});

		it("keeps a split's new id through undo and redo", () => {
			const editor = historyEditor();
			Transforms.splitNodes(editor, { at: { path: [0, 0], offset: 1 } });
			const split = ids(editor);

			HistoryEditor.undo(editor);
			HistoryEditor.redo(editor);

			expect(ids(editor)).toEqual(split);
		});
	});
});
