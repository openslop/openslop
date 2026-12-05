"use client";

import type { MouseEvent } from "react";
import { ReactEditor, useSlateStatic } from "slate-react";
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

// A click on a gap or padding would put the caret in the nearest text, so only a prompt or a control takes clicks.
const PROMPT_OR_CONTROL =
	'[data-slot="element-input"], button, a, input, textarea, select, [role="slider"], [tabindex]';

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

	const leaveOnChromeClick = (event: MouseEvent) => {
		if (!(event.target instanceof Element)) return;
		if (event.target.closest(PROMPT_OR_CONTROL)) return;
		event.preventDefault();
		ReactEditor.blur(editor);
	};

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
					onMouseDown={leaveOnChromeClick}
					className={`${CANVAS_TEXT_CLASS} outline-none`}
				/>
				<DragOverlay>
					{isContentElement(dragged) && <DragOverlayPreview block={dragged} />}
				</DragOverlay>
			</DndContext>
		</DragTransferContext>
	);
}
