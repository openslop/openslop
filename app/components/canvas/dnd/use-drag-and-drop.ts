import { useState } from "react";
import {
	type DragEndEvent,
	type DragOverEvent,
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
import { createStore } from "zustand/vanilla";
import {
	crossSceneTransfer,
	moveDraggedElement,
	type DragTransfer,
} from "@/lib/canvas/drag-ops";

export function useDragAndDrop(editor: Editor) {
	const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
	const [dragTransferStore] = useState(() =>
		createStore<DragTransfer | null>(() => null),
	);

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

	// Leaving every droppable arrives as `over: null`.
	const handleDragOver = ({ active, over }: DragOverEvent) => {
		dragTransferStore.setState(
			over && crossSceneTransfer(editor, String(active.id), String(over.id)),
		);
	};

	const handleDragEnd = ({ active, over }: DragEndEvent) => {
		setActiveId(null);
		dragTransferStore.setState(null);

		if (!over?.id || active.id === over.id) return;

		moveDraggedElement(editor, String(active.id), String(over.id));
	};

	const handleDragCancel = () => {
		setActiveId(null);
		dragTransferStore.setState(null);
	};

	return {
		activeId,
		dragTransferStore,
		sensors,
		handleDragStart,
		handleDragOver,
		handleDragEnd,
		handleDragCancel,
	};
}
