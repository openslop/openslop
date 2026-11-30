import { describe, expect, it } from "vitest";
import { createEditor, Transforms, Element, Editor } from "slate";
import { HistoryEditor, withHistory } from "slate-history";
import { withReact } from "slate-react";
import { withNodeId } from "../plugins/with-node-id";
import { content } from "./fixtures";

function makeEditor() {
	const editor = withNodeId(withReact(createEditor()));
	editor.children = [
		{
			id: "root",
			type: "speech",
			children: [{ id: "t0", text: "Hello" }],
		},
	];
	return editor;
}

describe("withNodeId", () => {
	describe("insert_node", () => {
		it("assigns an ID to an inserted element", () => {
			const editor = makeEditor();
			const node = {
				type: "image" as const,
				children: [{ text: "test" }],
			} as Element;

			Transforms.insertNodes(editor, node, { at: [1] });

			const inserted = editor.children[1] as Element;
			expect(inserted.id).toBeDefined();
		});

		it("preserves an existing ID", () => {
			const editor = makeEditor();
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

	describe("split_node", () => {
		it("produces a new, different ID for the split node", () => {
			const editor = makeEditor();
			// Place cursor in middle of "Hello"
			Transforms.select(editor, { path: [0, 0], offset: 2 });
			Editor.normalize(editor, { force: true });
			Transforms.splitNodes(editor);

			const first = editor.children[0] as Element;
			const second = editor.children[1] as Element;
			expect(first.id).toBeDefined();
			expect(second.id).toBeDefined();
			expect(first.id).not.toBe(second.id);
		});
	});

	describe("undo and redo", () => {
		function makeHistoryEditor() {
			const editor = withNodeId(withHistory(withReact(createEditor())));
			editor.children = [
				content("speech", "a", "one"),
				content("speech", "b", "two"),
			];
			return editor;
		}
		const ids = (editor: Editor) => editor.children.map((node) => node.id);

		it("brings a merged element back with its own id", () => {
			const editor = makeHistoryEditor();
			Transforms.mergeNodes(editor, { at: [1] });
			expect(ids(editor)).toEqual(["a"]);

			HistoryEditor.undo(editor);

			expect(ids(editor)).toEqual(["a", "b"]);
		});

		it("keeps a split's new id through undo and redo", () => {
			const editor = makeHistoryEditor();
			Transforms.splitNodes(editor, { at: { path: [0, 0], offset: 1 } });
			const split = ids(editor);

			HistoryEditor.undo(editor);
			HistoryEditor.redo(editor);

			expect(ids(editor)).toEqual(split);
		});
	});

	describe("insertFragment (paste)", () => {
		it("assigns fresh IDs to pasted fragment nodes", () => {
			const editor = makeEditor();
			Transforms.select(editor, Editor.end(editor, []));

			const originalId = "original-id";
			const fragment = [
				{
					id: originalId,
					type: "music" as const,
					children: [{ id: "orig-child", text: "pasted" }],
				},
			];

			editor.insertFragment(fragment);

			const hasOriginalId = editor.children.some(
				(n) => (n as Element).id === originalId,
			);
			expect(hasOriginalId).toBe(false);
		});
	});
});
