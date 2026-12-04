import type { ReactNode } from "react";
import { ActionMenu } from "@/components/ui/action-menu";
import type { ContentType } from "@/lib/canvas/types";
import { ELEMENT_LIST } from "./element-configs";
import { ElementTypeIcon } from "./element-type-icon";

/** A menu of the element types, opened by `children`. */
export function AddElementMenu({
	onAdd,
	align = "center",
	children,
}: {
	onAdd: (type: ContentType) => void;
	align?: "start" | "center" | "end";
	children: ReactNode;
}) {
	return (
		<ActionMenu
			items={ELEMENT_LIST.map(({ type, label }) => ({
				key: type,
				label,
				icon: <ElementTypeIcon type={type} />,
				onSelect: () => onAdd(type),
			}))}
			align={align}
			contentClassName="w-40"
			itemClassName="rounded-lg py-1"
		>
			{children}
		</ActionMenu>
	);
}
