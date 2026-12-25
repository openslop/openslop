import { describe, expect, it } from "vitest";
import { Editor, Transforms } from "slate";
import { HistoryEditor, withHistory } from "slate-history";

import type { ConnectorModels } from "@/lib/connectors/models";
import { isScene } from "../scenes";
import { insertScene } from "../insert-scene";
import { flatAttributes } from "../element-attributes";
import { withScenes } from "../editor/with-scenes";
import { makeEditor } from "./_assets";
import { content, scene, shape } from "./_fixtures";

const seededEditor = (defaultModels: ConnectorModels = {}) =>
	makeEditor(
		[
			{
				id: "scene-1",
				type: "scene",
				children: [
					{
						id: "img-1",
						type: "image",
						children: [{ id: "t1", text: "a cat" }],
					},
				],
			},
		],
		defaultModels,
	);

describe("insertScene", () => {
	it("inserts a scene holding one foreground element", () => {
		const editor = seededEditor();
		Editor.withoutNormalizing(editor, () => {
			insertScene(editor, [0]);
		});

		const inserted = editor.children[0];
		expect(isScene(inserted)).toBe(true);
		if (!isScene(inserted)) return;
		expect(inserted.children).toHaveLength(1);
		expect(inserted.children[0].type).toBe("image");
	});

	it("starts the scene's element on the editor's default model", () => {
		const pinned = { provider: "runware", model: "Seedream 5 Lite" } as const;
		const editor = seededEditor({ image: pinned });
		Editor.withoutNormalizing(editor, () => {
			insertScene(editor, [0]);
		});

		const inserted = editor.children[0];
		if (!isScene(inserted)) throw new Error("expected a scene");
		expect(flatAttributes(inserted.children[0])).toMatchObject(pinned);
	});

	it("inserts at the given path", () => {
		const editor = seededEditor();
		let id = "";
		Editor.withoutNormalizing(editor, () => {
			id = insertScene(editor, [1]);
		});

		expect(editor.children).toHaveLength(2);
		const inserted = editor.children[1];
		expect(isScene(inserted) && inserted.id).toBe(id);
	});

	it.each([
		["before", [0], ["image", "speech"]],
		["after", [1], ["speech", "image"]],
	])(
		"joins a scene with no visual when added %s it, and every edit still undoes",
		(_, at, joined) => {
			const editor = withScenes(
				withHistory(makeEditor([scene([content("speech", "n1", "Once")])])),
			);
			const before = editor.children;

			insertScene(editor, at);
			expect(shape(editor)).toEqual([joined]);

			HistoryEditor.withNewBatch(editor, () =>
				Transforms.insertText(editor, "!", {
					at: Editor.end(editor, [0, joined.indexOf("speech")]),
				}),
			);
			HistoryEditor.undo(editor);
			HistoryEditor.undo(editor);

			expect(editor.children).toEqual(before);
		},
	);
});
