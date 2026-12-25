import { Editor, Path, Transforms, type NodeEntry } from "slate";
import { findBlockById } from "./editor-ops";
import { isScene, parentSceneId } from "./scenes";
import type { CanvasBlock } from "./types";

/** Where an incoming cross-scene drag would land. */
export type DragTransfer = { sceneId: string; atIndex: number };

/** Content dropped on a scene appends to it; dropped on content, it takes that slot. */
function contentSlot([node, path]: NodeEntry<CanvasBlock>): Path {
	return isScene(node) ? [...path, node.children.length] : path;
}

/** Moves the dragged element to where it was dropped. Dropped on its own scene, it stays where it is. */
export function moveDraggedElement(
	editor: Editor,
	activeId: string,
	overId: string,
): void {
	const activeEntry = findBlockById(editor, activeId);
	const overEntry = findBlockById(editor, overId);
	if (!activeEntry || !overEntry) return;

	const [, activePath] = activeEntry;
	const [, overPath] = overEntry;

	if (Path.isParent(overPath, activePath)) return;
	Transforms.moveNodes(editor, { at: activePath, to: contentSlot(overEntry) });
}

/** Where the dragged element would land in another scene. Null when `over` is in its own scene. */
export function crossSceneTransfer(
	editor: Editor,
	activeId: string,
	overId: string,
): DragTransfer | null {
	const activeEntry = findBlockById(editor, activeId);
	const overEntry = findBlockById(editor, overId);
	if (!activeEntry || !overEntry) return null;

	const [, activePath] = activeEntry;
	const slot = contentSlot(overEntry);
	const sceneId = parentSceneId(editor, slot);
	if (sceneId === parentSceneId(editor, activePath)) return null;
	return { sceneId, atIndex: slot[slot.length - 1] };
}
