import isString from "lodash/isString";
import mapValues from "lodash/mapValues";
import omit from "lodash/omit";
import pickBy from "lodash/pickBy";
import round from "lodash/round";
import { Editor, Element, type NodeEntry, Path, Transforms } from "slate";
import type { CanvasBlock, CanvasElement } from "./types";
import type { GenerationInputs } from "@/lib/generation/inputs";
import type { TrimEdge } from "@/lib/render/clip-trim";
import { flatAttributes, splitAttributes } from "./element-attributes";
import { withoutCaretMarker, ZERO_WIDTH_SPACE } from "./constants";
import { newElementAttributes } from "./create-canvas-element";
import { attributeSchemaFor } from "./element-connector";
import { isCanvasElement } from "./guards";
import { getElementText } from "./osml-serializer";
import { makeNodeId } from "./node-utils";

/** Any block by id, a scene or an element. Use {@link findElementById} when a scene will not do. */
export function findBlockById(
	editor: Editor,
	id: string,
): NodeEntry<CanvasBlock> | null {
	const [entry] = Editor.nodes<CanvasBlock>(editor, {
		at: [],
		match: (n) => Element.isElement(n) && n.id === id,
	});
	return entry ?? null;
}

export function removeBlock(editor: Editor, id: string): void {
	const found = findBlockById(editor, id);
	if (!found) throw new Error(`Block "${id}" is not on the canvas`);
	Transforms.removeNodes(editor, { at: found[1] });
}

export function findElementById(
	editor: Editor,
	id: string,
): NodeEntry<CanvasElement> | null {
	const [entry] = Editor.nodes<CanvasElement>(editor, {
		at: [],
		match: (n) => isCanvasElement(n) && n.id === id,
	});
	return entry ?? null;
}

export function requireElement(
	editor: Editor,
	id: string,
): NodeEntry<CanvasElement> {
	const found = findElementById(editor, id);
	if (!found) throw new Error(`Element "${id}" is not on the canvas`);
	return found;
}

export function duplicateElement(editor: Editor, id: string): string {
	const [element, path] = requireElement(editor, id);
	const copyId = makeNodeId();
	Transforms.insertNodes(
		editor,
		{
			...element,
			id: copyId,
			children: element.children.map((child) => ({
				...child,
				id: makeNodeId(),
			})),
		},
		{ at: Path.next(path) },
	);
	return copyId;
}

/** Takes body text and adds the deletion-guard marker, which the full-range replace below drops. */
export function updateElementText(
	editor: Editor,
	id: string,
	newText: string,
): void {
	const [element, path] = requireElement(editor, id);
	const currentText = getElementText(element);
	const nextText = ZERO_WIDTH_SPACE + withoutCaretMarker(newText);
	if (currentText === nextText) return;

	if (nextText.startsWith(currentText)) {
		Transforms.insertText(editor, nextText.slice(currentText.length), {
			at: Editor.end(editor, path),
			voids: true,
		});
		return;
	}
	// Given a range, insertText would move the user's caret here.
	Editor.withoutNormalizing(editor, () => {
		const at = Editor.range(editor, path);
		Transforms.delete(editor, { at, voids: true });
		Transforms.insertText(editor, nextText, { at: at.anchor, voids: true });
	});
}

/** Puts an element back on the prompt and attributes a version was generated from. */
export function applyElementVersion(
	editor: Editor,
	id: string,
	{ inputs }: { inputs: Pick<GenerationInputs, "prompt" | "attributes"> },
): void {
	const [, path] = requireElement(editor, id);
	Transforms.setNodes(
		editor,
		{ generationAttributes: mapValues(inputs.attributes, String) },
		{ at: path },
	);
	updateElementText(editor, id, inputs.prompt);
}

/** A nil value deletes its key. */
export type AttributeChanges = Record<string, string | null | undefined>;

export const withAttrs = (
	attributes: Record<string, string>,
	changes: AttributeChanges,
): Record<string, string> => pickBy({ ...attributes, ...changes }, isString);

/** `changes` over the element's attributes, on the project's model when they leave it none. */
export const mergedAttributes = (
	editor: Editor,
	element: CanvasElement,
	changes: AttributeChanges,
): Record<string, string> =>
	newElementAttributes(
		element.type,
		withAttrs(flatAttributes(element), changes),
		editor.defaultModels(),
	);

/** Resolved as a reload resolves them, so a dropped key plays at its default. */
export function mergeAttrs(
	editor: Editor,
	id: string,
	attrs: AttributeChanges,
): void {
	const [element, path] = requireElement(editor, id);
	const merged = mergedAttributes(editor, element, attrs);
	const resolved = attributeSchemaFor(element.type, merged).resolve(merged);
	Transforms.setNodes(editor, splitAttributes(resolved), { at: path });
}

const TRIM_KEYS = {
	start: "trimStart",
	end: "trimEnd",
} as const satisfies Record<TrimEdge, string>;

/** To the hundredth: the layout snaps whatever is stored onto the frame grid. */
export const setTrimPoint = (
	editor: Editor,
	id: string,
	edge: TrimEdge,
	sec: number,
): void => mergeAttrs(editor, id, { [TRIM_KEYS[edge]]: String(round(sec, 2)) });

export function resetTrim(editor: Editor, id: string, edge: TrimEdge): void {
	const [element, path] = requireElement(editor, id);
	const layout = element.layoutAttributes ?? {};
	const key = TRIM_KEYS[edge];
	if (!(key in layout)) return;
	Transforms.setNodes(
		editor,
		{ layoutAttributes: omit(layout, key) },
		{ at: path },
	);
}
