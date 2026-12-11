import { useMemo } from "react";
import { createEditor, Descendant } from "slate";
import { Editable, Slate } from "slate-react";
import type { ContentElement } from "@/lib/canvas/types";
import { useAssets } from "@/lib/canvas/use-assets";
import { ElementContainer } from "../elements/element-container";
import { withCanvas } from "@/lib/canvas/plugins/with-canvas";
import {
	CANVAS_TEXT_CLASS,
	renderCanvasElement,
} from "../render-canvas-element";
import styles from "../styles/sortable.module.css";

const renderElement = renderCanvasElement({
	Scene: ({ children }) => children,
	Content: ElementContainer,
});

/** Draws the dragged card in a throwaway editor, with the assets so its name chips still resolve. */
export function DragOverlayPreview({ block }: { block: ContentElement }) {
	const assets = useAssets();
	const editor = useMemo(() => withCanvas(createEditor()), []);
	const value = useMemo<Descendant[]>(
		() => structuredClone([...assets, block]),
		[assets, block],
	);

	return (
		<div className={styles.dragOverlay}>
			<Slate editor={editor} initialValue={value}>
				<Editable
					readOnly={true}
					renderElement={renderElement}
					className={`${CANVAS_TEXT_CLASS} text-center break-all`}
				/>
			</Slate>
		</div>
	);
}
