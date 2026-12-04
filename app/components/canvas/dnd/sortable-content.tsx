import { Path } from "slate";
import { RenderElementProps, ReactEditor, useSlateStatic } from "slate-react";
import type { ContentElement, ContentType } from "@/lib/canvas/types";
import { parentSceneId } from "@/lib/canvas/scenes";
import { ELEMENT_LIST } from "../elements/element-configs";
import { ElementTypeIcon } from "../elements/element-type-icon";
import { insertElement } from "@/lib/canvas/insert-element";
import { ElementContainer } from "../elements/element-container";
import { REVEAL_ON_HOVER } from "../elements/reveal-on-hover";
import { SortableItem } from "./sortable-item";
import { useDropIndex } from "./drag-transfer-context";
import { InsertMenu, type InsertOption } from "./sortable-actions";

const INSERT_OPTIONS: InsertOption<ContentType>[] = ELEMENT_LIST.map(
	({ type, label }) => ({
		key: type,
		label,
		icon: <ElementTypeIcon type={type} />,
	}),
);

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
				className="group/insert relative h-1.5 select-none"
				contentEditable={false}
			>
				<div
					className={`absolute inset-x-0 -inset-y-1 z-10 flex items-center justify-center ${REVEAL_ON_HOVER.insert}`}
				>
					<InsertMenu options={INSERT_OPTIONS} onInsert={handleInsert} />
				</div>
			</div>
		</SortableItem>
	);
}
