import { Path, Transforms, type Editor } from "slate";
import { findBlockById } from "./editor-ops";

/** Drops a card where the canvas-wide sortable list shows it: the hovered card's slot, or after it from a scene above. */
export function moveDraggedElement(
	editor: Editor,
	activeId: string,
	overId: string,
): void {
	const active = findBlockById(editor, activeId);
	const over = findBlockById(editor, overId);
	if (!active || !over) return;

	const [, from] = active;
	const [, onto] = over;
	const to =
		Path.isSibling(from, onto) || Path.isBefore(onto, from)
			? onto
			: Path.next(onto);
	Transforms.moveNodes(editor, { at: from, to });
}
