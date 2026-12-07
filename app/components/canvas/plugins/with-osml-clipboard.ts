import { Editor, Range } from "slate";
import type { CanvasEditor } from "@/lib/canvas/types";
import { serializeOSMLWithScenes } from "@/lib/canvas/osml-serializer";
import { parseOSML } from "@/lib/canvas/osml-stream-parser";
import { splitScenes } from "@/lib/project/serialize";
import { isContentElement, isCanvasElement } from "@/lib/canvas/guards";

/** A fragment keeps the ancestor chain, so a few words would still carry their tags. */
const coversWholeElement = (editor: CanvasEditor, at: Range) =>
	Array.from(Editor.nodes(editor, { at, match: isContentElement })).some(
		([, path]) => Range.surrounds(at, Editor.range(editor, path)),
	);

/**
 * Puts OSML on `text/plain`. The Slate fragment is left untouched, so in-app
 * copy/paste stays lossless and keeps flowing through `withFlatPaste` and
 * `withNodeId`.
 */
export const withOSMLClipboard = (editor: CanvasEditor): CanvasEditor => {
	const { setFragmentData } = editor;

	editor.setFragmentData = (data, originEvent) => {
		setFragmentData(data, originEvent);
		const { selection } = editor;
		if (!selection || Range.isCollapsed(selection)) return;
		if (!coversWholeElement(editor, selection)) return;
		data.setData("text/plain", serializeOSMLWithScenes(editor.getFragment()));
	};

	editor.insertTextData = (data) => {
		const text = data.getData("text/plain");
		const elements = splitScenes(text)
			.flatMap((sceneOsml) => parseOSML(sceneOsml, editor.defaultModels()))
			.filter(isCanvasElement);
		if (elements.length === 0) {
			editor.insertText(text.replace(/\r\n?/g, "\n"));
			return true;
		}
		editor.insertFragment(elements);
		return true;
	};

	return editor;
};
