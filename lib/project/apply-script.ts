import { Editor, Transforms } from "slate";
import type { CanvasEditor } from "@/lib/canvas/types";
import { deserializeWithScenes } from "./serialize";

/**
 * Replaces the document and clears the undo stack, whose entries point at
 * paths this swap removes.
 */
export function applyScriptToEditor(
	editor: CanvasEditor,
	script: string,
	sceneId?: (index: number) => string,
): void {
	const nodes = deserializeWithScenes(script, editor.defaultModels(), sceneId);

	Editor.withoutNormalizing(editor, () => {
		Transforms.removeNodes(editor, {
			at: [],
			match: (_node, path) => path.length === 1,
		});
		Transforms.insertNodes(editor, nodes, { at: [0] });
	});
	Editor.normalize(editor, { force: true });
	editor.history = { undos: [], redos: [] };
}
