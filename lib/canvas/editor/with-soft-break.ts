import type { CanvasEditor } from "@/lib/canvas/types";
import { ZERO_WIDTH_SPACE } from "@/lib/canvas/constants";

export const withSoftBreak = (editor: CanvasEditor): CanvasEditor => {
	const { insertTextData } = editor;
	// Chrome can't place a caret after a newline followed by a void element (e.g. character chip)
	editor.insertSoftBreak = () => editor.insertText(`\n${ZERO_WIDTH_SPACE}`);
	// Slate's default splits the element at every newline; a canvas element keeps them inside.
	editor.insertTextData = (data) => {
		const text = data.getData("text/plain");
		if (!text) return insertTextData(data);
		editor.insertText(text.replace(/\r\n?/g, "\n"));
		return true;
	};
	return editor;
};
