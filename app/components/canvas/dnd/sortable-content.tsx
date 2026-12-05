import { useMemo } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Path } from "slate";
import { RenderElementProps, ReactEditor, useSlateStatic } from "slate-react";
import type { ContentElement, ContentType } from "@/lib/canvas/types";
import { insertElement } from "@/lib/canvas/insert-element";
import { ElementContainer } from "../elements/element-container";
import { REVEAL_ON_HOVER } from "../elements/reveal-on-hover";
import { Plus } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { AddElementMenu } from "../elements/add-element-menu";
import styles from "../styles/sortable.module.css";
import { splitTextDirection } from "../utils/text-direction";
import { SortableHandleContext } from "./sortable-actions";

export function SortableContent({
	attributes,
	element,
	children,
}: {
	attributes: RenderElementProps["attributes"];
	element: ContentElement;
	children: React.ReactNode;
}) {
	const editor = useSlateStatic();

	const handleInsert = (type: ContentType) => {
		insertElement(
			editor,
			type,
			Path.next(ReactEditor.findPath(editor, element)),
		);
	};

	return (
		<SortableItem id={element.id} attributes={attributes}>
			<ElementContainer attributes={attributes} element={element}>
				{children}
			</ElementContainer>
			<div
				data-insert-gap
				className="group/insert relative h-1.5 select-none"
				contentEditable={false}
			>
				<div
					className={`absolute inset-x-0 -inset-y-1 z-10 flex items-center justify-center ${REVEAL_ON_HOVER.insert}`}
				>
					<AddElementMenu onAdd={handleInsert}>
						<IconButton
							ariaLabel="Insert element"
							variant="quiet"
							size="sm"
							shape="round"
							chip
						>
							<Plus />
						</IconButton>
					</AddElementMenu>
				</div>
			</div>
		</SortableItem>
	);
}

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
