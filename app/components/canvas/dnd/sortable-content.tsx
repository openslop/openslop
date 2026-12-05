import { Path } from "slate";
import { RenderElementProps, ReactEditor, useSlateStatic } from "slate-react";
import type { ContentElement, ContentType } from "@/lib/canvas/types";
import { insertElement } from "@/lib/canvas/insert-element";
import { ElementContainer } from "../elements/element-container";
import { REVEAL_ON_HOVER } from "../elements/reveal-on-hover";
import { SortableItem } from "./sortable-item";
import { Plus } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { AddElementMenu } from "../elements/add-element-menu";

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
