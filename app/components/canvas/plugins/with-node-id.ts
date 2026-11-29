import { Node } from "slate";
import type { CanvasEditor } from "@/lib/canvas/types";
import {
	assignIdRecursively,
	makeNodeId,
	stripIds,
} from "@/lib/canvas/node-utils";

export const withNodeId = (editor: CanvasEditor): CanvasEditor => {
	const { apply, insertFragment } = editor;

	editor.insertFragment = (fragment) => {
		insertFragment(fragment.map(stripIds));
	};

	editor.apply = (operation) => {
		if (operation.type === "insert_node") assignIdRecursively(operation.node);
		// A new split copies the source's id; the split that undoes a merge brings back its own.
		if (
			operation.type === "split_node" &&
			operation.properties.id === Node.get(editor, operation.path).id
		) {
			operation.properties.id = makeNodeId();
		}
		return apply(operation);
	};

	return editor;
};
