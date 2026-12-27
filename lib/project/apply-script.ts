import { Editor, Transforms } from "slate";
import type { CanvasEditor } from "@/lib/canvas/types";
import { deserializeWithScenes } from "@/lib/canvas/osml-deserializer";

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
	// Undo entries point at paths the swap removed.
	editor.history = { undos: [], redos: [] };
}
