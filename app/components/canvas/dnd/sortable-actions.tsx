import { createContext, use, type Ref } from "react";
import type {
	DraggableAttributes,
	DraggableSyntheticListeners,
} from "@dnd-kit/core";
import { GripVertical } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";

type SortableHandle = {
	ref?: Ref<HTMLButtonElement>;
	attributes?: DraggableAttributes;
	listeners?: DraggableSyntheticListeners;
};

/** What a drag handle needs to drag its card. Empty where nothing can be dragged, like the drag overlay. */
export const SortableHandleContext = createContext<SortableHandle>({});

export function DragHandle() {
	const { ref, attributes, listeners } = use(SortableHandleContext);
	return (
		<TooltipIconButton
			ref={ref}
			label="Drag to reorder"
			variant="quiet"
			size="sm"
			className="cursor-grab touch-none active:cursor-grabbing"
			{...attributes}
			{...listeners}
		>
			<GripVertical />
		</TooltipIconButton>
	);
}
