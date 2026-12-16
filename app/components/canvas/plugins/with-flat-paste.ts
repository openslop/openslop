import isString from "lodash/isString";
import pickBy from "lodash/pickBy";
import type { CanvasEditor, CanvasElement } from "@/lib/canvas/types";
import { isScene } from "@/lib/canvas/scenes";
import { isCanvasElement } from "@/lib/canvas/guards";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";

/** Any page can put a Slate fragment on the clipboard, so pasted elements are rebuilt through their schema. */
export const withFlatPaste = (editor: CanvasEditor): CanvasEditor => {
	const { insertFragment } = editor;

	const rebuilt = (element: CanvasElement) =>
		createCanvasElement(element.type, {
			attrs: pickBy(flatAttributes(element), isString),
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

	return editor;
};
