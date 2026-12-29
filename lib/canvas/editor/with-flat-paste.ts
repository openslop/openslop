import type { CanvasEditor, CanvasElement } from "@/lib/canvas/types";
import { isScene } from "@/lib/canvas/scenes";
import { isCanvasElement } from "@/lib/canvas/guards";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { withAttrs } from "@/lib/canvas/editor-ops";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";

/** Any page can put a Slate fragment on the clipboard, so pasted elements are rebuilt through their schema. */
export const withFlatPaste = (editor: CanvasEditor): CanvasEditor => {
	const { insertFragment, insertTextData } = editor;

	const rebuilt = (element: CanvasElement) =>
		createCanvasElement(element.type, {
			attrs: withAttrs({}, flatAttributes(element)),
			text: getElementBodyText(element),
			defaultModels: editor.defaultModels(),
		});

	editor.insertFragment = (fragment) => {
		insertFragment(
			fragment
				.flatMap((n) => (isScene(n) ? n.children : [n]))
				.filter(isCanvasElement)
				.map(rebuilt),
		);
	};

	// Slate's default splits the element at every newline; a canvas element keeps them inside.
	editor.insertTextData = (data) => {
		const text = data.getData("text/plain");
		if (!text) return insertTextData(data);
		editor.insertText(text.replace(/\r\n?/g, "\n"));
		return true;
	};

	return editor;
};
