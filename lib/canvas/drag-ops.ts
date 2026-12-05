import { Editor, Path, Transforms, type NodeEntry } from "slate";
import { findBlockById } from "./editor-ops";
import { isScene } from "./scenes";
import type { CanvasBlock } from "./types";

/** What a card or a scene tells dnd-kit about itself. */
export type SortableData = { sceneId: string };

/** The shape dnd-kit hands back for the dragged and the hovered item. */
type DragEntry = { id: string | number; data: { current?: unknown } };

/** Where an incoming cross-scene drag would land. */
export type DragTransfer = { sceneId: string; atIndex: number };

// dnd-kit hands `data` back untyped; SortableItem and SceneContainer are its only authors.
const sortableData = (entry: DragEntry) => entry.data.current as SortableData;

/** Content dropped on a scene appends to it; dropped on content, it takes that slot. */
function contentSlot([node, path]: NodeEntry<CanvasBlock>): Path {
	return isScene(node) ? [...path, node.children.length] : path;
}

/** Where a dragged element lands when dropped on `overId`; dropped on its own scene, it stays put. */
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

/** The slot content would take if dropped on `over` in another scene; null within its own scene. */
export function crossSceneTransfer(
	editor: Editor,
	active: DragEntry,
	over: DragEntry,
): DragTransfer | null {
	const from = sortableData(active);
	const to = sortableData(over);
	if (from.sceneId === to.sceneId) return null;
	const overEntry = findBlockById(editor, String(over.id));
	if (!overEntry) return null;
	const slot = contentSlot(overEntry);
	return { sceneId: to.sceneId, atIndex: slot[slot.length - 1] };
}
