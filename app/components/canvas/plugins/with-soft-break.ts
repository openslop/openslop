import type { CanvasEditor } from "@/lib/canvas/types";
import { ZERO_WIDTH_SPACE } from "@/lib/canvas/constants";

/** A soft break stays inside its element. */
export const withSoftBreak = (editor: CanvasEditor): CanvasEditor => {
	// Chrome can't place a caret after a newline followed by a void element (e.g. character chip)
	editor.insertSoftBreak = () => editor.insertText(`\n${ZERO_WIDTH_SPACE}`);
	return editor;
};
