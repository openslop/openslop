import { Transforms } from "slate";
import { withHistory } from "slate-history";
import { describe, expect, it } from "vitest";
import { makeEditor } from "@/lib/canvas/__tests__/_assets";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { serializeOSMLWithScenes } from "@/lib/canvas/osml-serializer";
import { isScene } from "@/lib/canvas/scenes";
import { applyScriptToEditor } from "../apply-script";

const sceneWithId = (id: string) =>
	scene([content("speech", `${id}-speech`, "hello")], id);

const historyEditor = () => withHistory(makeEditor());

describe("applyScriptToEditor", () => {
	it("does not save project load operations to undo history", () => {
		const editor = historyEditor();
		applyScriptToEditor(editor, serializeOSMLWithScenes([sceneWithId("a")]));

		expect(editor.children.filter(isScene)).toHaveLength(1);
		expect(editor.history.undos).toEqual([]);
	});

	it("drops undo entries that point into the replaced document", () => {
		const editor = historyEditor();
		const two = serializeOSMLWithScenes([sceneWithId("a"), sceneWithId("b")]);
		applyScriptToEditor(editor, two);

		const last = editor.children.length - 1;
		Transforms.insertText(editor, "!", {
			at: { path: [last, 0, 0], offset: 5 },
		});
		expect(editor.history.undos.length).toBeGreaterThan(0);

		applyScriptToEditor(editor, serializeOSMLWithScenes([sceneWithId("a")]));

		expect(editor.history.undos).toEqual([]);
		expect(() => {
			editor.undo();
		}).not.toThrow();
	});
});
