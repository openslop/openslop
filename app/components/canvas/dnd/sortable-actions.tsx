import { createContext, use, type ComponentProps, type Ref } from "react";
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

/** The sortable a drag handle moves; empty outside one, like in the drag overlay. */
export const SortableHandleContext = createContext<SortableHandle>({});

export function DragHandle(
	props: Omit<ComponentProps<typeof TooltipIconButton>, "label">,
) {
	const { ref, attributes, listeners } = use(SortableHandleContext);
	return (
		<TooltipIconButton
			ref={ref}
			label="Drag to reorder"
			variant="quiet"
			size="sm"
			className="cursor-grab active:cursor-grabbing"
			{...attributes}
			{...listeners}
			{...props}
		>
			<GripVertical />
		</TooltipIconButton>
	);
}
