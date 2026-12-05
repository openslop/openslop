import { useState } from "react";
import {
	type DragEndEvent,
	type DragStartEvent,
	type UniqueIdentifier,
	KeyboardSensor,
	PointerSensor,
	TouchSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import type { Editor } from "slate";
import { moveDraggedElement } from "@/lib/canvas/drag-ops";

export function useDragAndDrop(editor: Editor) {
	const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);

	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(TouchSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);

	const handleDragStart = (event: DragStartEvent) => {
		setActiveId(event.active.id);
	};

	const handleDragEnd = ({ active, over }: DragEndEvent) => {
		setActiveId(null);
		if (!over?.id || active.id === over.id) return;
		moveDraggedElement(editor, String(active.id), String(over.id));
	};

	const handleDragCancel = () => {
		setActiveId(null);
	};

	return {
		activeId,
		sensors,
		handleDragStart,
		handleDragEnd,
		handleDragCancel,
	};
}
