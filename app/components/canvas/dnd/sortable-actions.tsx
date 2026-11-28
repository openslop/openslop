import { GripVertical, Plus } from "@/components/ui/icon";
import type {
	DraggableAttributes,
	DraggableSyntheticListeners,
} from "@dnd-kit/core";
import { ActionMenu } from "@/components/ui/action-menu";
import { IconButton } from "@/components/ui/icon-button";
import type { ContentType } from "@/lib/canvas/types";

export interface InsertOption {
	key: ContentType;
	label: string;
	icon: React.ReactNode;
}

export function InsertMenu({
	options,
	onInsert,
	onOpenChange,
}: {
	options: InsertOption[];
	onInsert: (key: ContentType) => void;
	onOpenChange: (open: boolean) => void;
}) {
	return (
		<ActionMenu
			items={options.map(({ key, label, icon }) => ({
				key,
				label,
				icon,
				onSelect: () => onInsert(key),
			}))}
			contentClassName="w-40"
			itemClassName="rounded-lg py-1"
			onOpenChange={onOpenChange}
		>
			<InsertButton />
		</ActionMenu>
	);
}

export function InsertButton(
	props: Omit<React.ComponentProps<typeof IconButton>, "ariaLabel">,
) {
	return (
		<IconButton
			ariaLabel="Insert item"
			variant="quiet"
			className="size-7 [&_.icon]:size-[18px]"
			{...props}
		>
			<Plus />
		</IconButton>
	);
}

export function DragHandle({
	attributes,
	listeners,
	ref,
}: {
	attributes?: DraggableAttributes;
	listeners?: DraggableSyntheticListeners;
	ref?: React.Ref<HTMLButtonElement>;
}) {
	return (
		<IconButton
			ref={ref}
			ariaLabel="Drag to reorder"
			variant="quiet"
			className="size-7 cursor-grab active:cursor-grabbing [&_.icon]:size-[22px]"
			{...attributes}
			{...listeners}
		>
			<GripVertical />
		</IconButton>
	);
}
