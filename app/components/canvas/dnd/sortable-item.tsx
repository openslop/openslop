import { useMemo } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { RenderElementProps } from "slate-react";
import styles from "../styles/sortable.module.css";
import { splitTextDirection } from "../utils/text-direction";
import { SortableHandleContext } from "./sortable-actions";

interface SortableItemProps {
	id: string;
	attributes: RenderElementProps["attributes"];
	children: React.ReactNode;
}

/** Makes `children` sortable; takes them prebuilt, as every sortable re-renders on each drag move. */
export function SortableItem({ id, attributes, children }: SortableItemProps) {
	const {
		listeners,
		setNodeRef,
		setActivatorNodeRef,
		transform,
		transition,
		isDragging,
		isSorting,
		attributes: sortableAttributes,
	} = useSortable({ id });

	const { nodeAttributes } = splitTextDirection(attributes);
	// Every sortable re-renders on each drag move; a fresh value would re-walk every card for consumers.
	const handle = useMemo(
		() => ({
			ref: setActivatorNodeRef,
			attributes: sortableAttributes,
			listeners,
		}),
		[setActivatorNodeRef, sortableAttributes, listeners],
	);

	return (
		<div {...nodeAttributes}>
			<div
				className={styles.sortable}
				ref={setNodeRef}
				style={{
					transition,
					transform: CSS.Transform.toString(transform),
					pointerEvents: isSorting ? "none" : undefined,
					opacity: isDragging ? 0 : 1,
				}}
			>
				<SortableHandleContext value={handle}>{children}</SortableHandleContext>
			</div>
		</div>
	);
}
