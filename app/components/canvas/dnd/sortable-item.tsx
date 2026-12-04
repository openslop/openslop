import { useMemo } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { RenderElementProps } from "slate-react";
import type { SortableData } from "@/lib/canvas/drag-ops";
import type { CanvasBlock } from "@/lib/canvas/types";
import styles from "../styles/sortable.module.css";
import { splitTextDirection } from "../utils/text-direction";
import { SortableHandleContext } from "./sortable-actions";

// Drag start re-renders every sortable, so `children` is built by the
// caller: constructing it here rebuilds N card subtrees.
interface SortableItemProps {
	sceneId: string;
	wrapperStyle?: React.CSSProperties;
	attributes: RenderElementProps["attributes"];
	block: CanvasBlock;
	children: React.ReactNode;
}

/** Makes `children` sortable; a `DragHandle` anywhere inside moves it. */
export function SortableItem({
	sceneId,
	wrapperStyle,
	attributes,
	block,
	children,
}: SortableItemProps) {
	const {
		listeners,
		setNodeRef,
		setActivatorNodeRef,
		transform,
		transition,
		isDragging,
		isSorting,
		attributes: sortableAttributes,
	} = useSortable({
		id: block.id,
		data: { sceneId } satisfies SortableData,
	});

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
		<div {...nodeAttributes} style={wrapperStyle}>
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
