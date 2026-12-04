import { createContext, use, type ComponentProps, type Ref } from "react";
import type {
	DraggableAttributes,
	DraggableSyntheticListeners,
} from "@dnd-kit/core";
import { GripVertical, Plus } from "@/components/ui/icon";
import { ActionMenu } from "@/components/ui/action-menu";
import { IconButton, TooltipIconButton } from "@/components/ui/icon-button";

export interface InsertOption<K extends string = string> {
	key: K;
	label: string;
	icon: React.ReactNode;
}

export function InsertMenu<K extends string>({
	options,
	onInsert,
}: {
	options: InsertOption<K>[];
	onInsert: (key: K) => void;
}) {
	if (options.length === 0) return null;
	return (
		<ActionMenu
			items={options.map(({ key, label, icon }) => ({
				key,
				label,
				icon,
				onSelect: () => onInsert(key),
			}))}
			align="center"
			contentClassName="w-40"
			itemClassName="rounded-lg py-1"
		>
			<IconButton
				ariaLabel="Insert element"
				variant="quiet"
				size="sm"
				shape="round"
				chip
			>
				<Plus />
			</IconButton>
		</ActionMenu>
	);
}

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
