import { useMemo } from "react";
import { createEditor, Descendant } from "slate";
import { Editable, Slate } from "slate-react";
import type { ContentElement } from "@/lib/canvas/types";
import { useAssets } from "@/lib/canvas/use-assets";
import { ElementContainer } from "../elements/element-container";
import { withCanvas } from "../plugins/with-canvas";
import {
	CANVAS_TEXT_CLASS,
	renderCanvasElement,
} from "../render-canvas-element";
import styles from "../styles/sortable.module.css";

// Only cards are dragged, so the scratch canvas never holds a scene.
const renderElement = renderCanvasElement({
	Scene: ({ children }) => children,
	Content: ElementContainer,
});

/** Previews the dragged card in a scratch canvas holding it and the assets its chips resolve against. */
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
