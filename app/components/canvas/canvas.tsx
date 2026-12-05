"use client";

import { useSlateStatic } from "slate-react";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import { useDragAndDrop } from "./dnd/use-drag-and-drop";
import { canvasCollisionDetection } from "./dnd/collision-detection";
import { DragTransferContext } from "./dnd/drag-transfer-context";
import { findBlockById } from "@/lib/canvas/editor-ops";
import { isContentElement } from "@/lib/canvas/guards";
import { SortableContent } from "./dnd/sortable-content";
import { DragOverlayPreview } from "./dnd/drag-overlay";
import { MentionEditable } from "./elements/mention-editable";
import { SceneContainer } from "./elements/scene-container";
import {
	CANVAS_TEXT_CLASS,
	renderCanvasElement,
} from "./render-canvas-element";

const renderElement = renderCanvasElement({
	Scene: SceneContainer,
	Content: SortableContent,
});

export default function Canvas() {
	const editor = useSlateStatic();
	const {
		activeId,
		dragTransferStore,
		sensors,
		handleDragStart,
		handleDragOver,
		handleDragEnd,
		handleDragCancel,
	} = useDragAndDrop(editor);

	const dragged = activeId
		? findBlockById(editor, String(activeId))?.[0]
		: undefined;

	return (
		<DragTransferContext value={dragTransferStore}>
			<DndContext
				sensors={sensors}
				collisionDetection={canvasCollisionDetection}
				onDragStart={handleDragStart}
				onDragOver={handleDragOver}
				onDragEnd={handleDragEnd}
				onDragCancel={handleDragCancel}
			>
				<MentionEditable
					renderElement={renderElement}
					className={`${CANVAS_TEXT_CLASS} outline-none`}
				/>
				<DragOverlay>
					{isContentElement(dragged) && <DragOverlayPreview block={dragged} />}
				</DragOverlay>
			</DndContext>
		</DragTransferContext>
	);
}
