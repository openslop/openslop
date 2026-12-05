"use client";

import type { MouseEvent } from "react";
import type { Editor } from "slate";
import { ReactEditor, useSlateSelector, useSlateStatic } from "slate-react";
import { closestCenter, DndContext, DragOverlay } from "@dnd-kit/core";
import {
	SortableContext,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { shallow } from "zustand/shallow";
import { useDragAndDrop } from "./dnd/use-drag-and-drop";
import { findBlockById } from "@/lib/canvas/editor-ops";
import { isContentElement } from "@/lib/canvas/guards";
import { getContentElements } from "@/lib/canvas/scenes";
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

const selectCardIds = (editor: Editor) =>
	getContentElements(editor.children).map((card) => card.id);

// The browser drops the caret into the nearest text from a click on any gap or padding; only a prompt takes it.
const PROMPT_OR_CONTROL =
	'[data-slot="element-input"], button, a, input, textarea, select, [role="slider"], [tabindex]';

export default function Canvas() {
	const editor = useSlateStatic();
	const {
		activeId,
		sensors,
		handleDragStart,
		handleDragEnd,
		handleDragCancel,
	} = useDragAndDrop(editor);
	const cardIds = useSlateSelector(selectCardIds, shallow);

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
		<DndContext
			sensors={sensors}
			collisionDetection={closestCenter}
			onDragStart={handleDragStart}
			onDragEnd={handleDragEnd}
			onDragCancel={handleDragCancel}
		>
			<SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
				<MentionEditable
					renderElement={renderElement}
					onMouseDown={leaveOnChromeClick}
					className={`${CANVAS_TEXT_CLASS} outline-none`}
				/>
			</SortableContext>
			<DragOverlay>
				{isContentElement(dragged) && <DragOverlayPreview block={dragged} />}
			</DragOverlay>
		</DndContext>
	);
}
