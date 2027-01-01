import { Transforms, type Editor } from "slate";
import { findAsset, getAssets, nameProblem } from "@/lib/canvas/assets";
import { findElementById, updateElementText } from "@/lib/canvas/editor-ops";
import { insertElement } from "@/lib/canvas/insert-element";
import {
	OSMLStreamParser,
	type OSMLElement,
} from "@/lib/canvas/osml-stream-parser";
import { isScene } from "@/lib/canvas/scenes";
import { isContentType, type AssetType } from "@/lib/canvas/types";

const clearScript = (editor: Editor) =>
	Transforms.removeNodes(editor, { at: [], match: isScene });

const isNewAsset = (editor: Editor, type: AssetType, name?: string): boolean =>
	!nameProblem(editor.children, type, name) &&
	!findAsset(editor.children, type, name);

function placeFor(
	editor: Editor,
	{ type, attrs, text }: OSMLElement,
): number | undefined {
	if (isContentType(type)) return text ? editor.children.length : undefined;
	return isNewAsset(editor, type, attrs.name)
		? getAssets(editor.children).length
		: undefined;
}

/** Clears the canvas's script, keeping its assets, then writes OSML onto it as it arrives, each element growing as its text streams in. */
export function createScriptWriter(editor: Editor): (chunk: string) => void {
	clearScript(editor);
	const parser = new OSMLStreamParser();
	const written = new Map<OSMLElement, string>();

	const write = (element: OSMLElement) => {
		const { type, attrs, text } = element;
		const id = written.get(element);
		if (id) {
			if (findElementById(editor, id))
				updateElementText(editor, id, text.trim());
			return;
		}

		const at = placeFor(editor, element);
		if (at === undefined) return;
		written.set(element, insertElement(editor, type, [at], { attrs, text }));
	};

	return (chunk) => parser.appendChunk(chunk).forEach(write);
}
