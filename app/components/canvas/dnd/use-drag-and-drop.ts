import { useCallback, useState } from "react";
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
import { Editor } from "slate";
import { useSlateSelector } from "slate-react";
import { shallow } from "zustand/shallow";
import { crossSceneTransfer, moveDraggedElement } from "@/lib/canvas/drag-ops";
import { isScene } from "@/lib/canvas/scenes";
import { createDragTransferStore } from "./drag-transfer-context";

// Ids, not the document, so the canvas re-renders only when the scene order changes.
const selectSceneIds = (editor: Editor) =>
	editor.children.filter(isScene).map((scene) => scene.id);

export function useDragAndDrop(editor: Editor) {
	const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
	const [dragTransferStore] = useState(createDragTransferStore);

	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(TouchSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		}),
	);

	const sceneItems = useSlateSelector(selectSceneIds, shallow);

	const handleDragStart = useCallback((event: DragStartEvent) => {
		setActiveId(event.active.id);
	}, []);

	// Leaving every droppable arrives as `over: null`.
	const handleDragOver = useCallback(
		({ active, over }: DragOverEvent) => {
			dragTransferStore.set(over && crossSceneTransfer(editor, active, over));
		},
		[dragTransferStore, editor],
	);

	const handleDragEnd = useCallback(
		({ active, over }: DragEndEvent) => {
			setActiveId(null);
			dragTransferStore.set(null);

			if (!over?.id || active.id === over.id) return;

			moveDraggedElement(editor, String(active.id), String(over.id));
		},
		[dragTransferStore, editor],
	);

	const handleDragCancel = useCallback(() => {
		setActiveId(null);
		dragTransferStore.set(null);
	}, [dragTransferStore]);

	return {
		activeId,
		sceneItems,
		dragTransferStore,
		sensors,
		handleDragStart,
		handleDragOver,
		handleDragEnd,
		handleDragCancel,
	};
}
