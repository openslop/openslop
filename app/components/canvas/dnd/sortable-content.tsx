import { Path } from "slate";
import { RenderElementProps, ReactEditor, useSlateStatic } from "slate-react";
import type { ContentElement, ContentType } from "@/lib/canvas/types";
import { parentSceneId } from "@/lib/canvas/scenes";
import { insertElement } from "@/lib/canvas/insert-element";
import { ElementContainer } from "../elements/element-container";
import { REVEAL_ON_HOVER } from "../elements/reveal-on-hover";
import { SortableItem } from "./sortable-item";
import { useDropIndex } from "./drag-transfer-context";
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

	const path = ReactEditor.findPath(editor, element);
	const sceneId = parentSceneId(editor, path);

	const insertGap = useDropIndex(sceneId) === path[path.length - 1];

	const handleInsert = (type: ContentType) => {
		const elementPath = ReactEditor.findPath(editor, element);
		insertElement(editor, type, Path.next(elementPath));
	};

	return (
		<SortableItem
			sceneId={sceneId}
			sortableType="content"
			wrapperStyle={{
				marginTop: insertGap ? "3rem" : undefined,
				transition: "margin-top 200ms ease",
			}}
			attributes={attributes}
			block={element}
		>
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
