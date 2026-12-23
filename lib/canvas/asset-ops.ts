import isEqual from "lodash/isEqual";
import uniq from "lodash/uniq";
import { Editor, Transforms } from "slate";
import { HistoryEditor } from "slate-history";
import { serializeReferenceImages } from "@/lib/connectors/attributes/reference-images";
import {
	findAsset,
	isAsset,
	isNamedAsset,
	ASSET_KIND_SPECS,
	type AssetKind,
	resolveElementReferences,
	REFERENCE_URLS_ATTR,
	referenceUrls,
	requireAsset,
} from "./assets";
import {
	applyElementVersion,
	mergeAttrs,
	requireElement,
	updateElementText,
	withAttrs,
	type AttributeChanges,
} from "./editor-ops";
import { createCanvasElement } from "./create-canvas-element";
import { isAssetElement, isProjectAsset } from "./guards";
import { insertElement } from "./insert-element";
import { getElementBodyText } from "./osml-serializer";
import type { ElementVersion } from "@/lib/generation/versions";
import type {
	AssetElement,
	AssetType,
	ElementType,
	MediaDraftType,
} from "./types";

type AssetPatch = { attrs?: AttributeChanges; text?: string };

export function setAsset(
	editor: Editor,
	type: AssetType,
	name: string | undefined,
	{ attrs = {}, text }: AssetPatch = {},
): void {
	const asset = findAsset(editor.children, type, name);
	if (!asset) {
		insertElement(editor, type, [0], {
			attrs: withAttrs({}, { name, ...attrs }),
			text,
		});
		return;
	}
	mergeAttrs(editor, asset.id, attrs);
	if (text !== undefined) updateElementText(editor, asset.id, text);
}

export function ensureAsset(
	editor: Editor,
	type: AssetType,
	name?: string,
): void {
	if (!findAsset(editor.children, type, name)) setAsset(editor, type, name);
}

export function setReferenceImages(editor: Editor, urls: string[]): void {
	setAsset(editor, "asset_references", undefined, {
		attrs: { [REFERENCE_URLS_ATTR]: serializeReferenceImages(uniq(urls)) },
	});
}

/** An element still on the project's references starts its own from them. */
export function addElementReferences(
	editor: Editor,
	id: string,
	attrKey: string,
	added: string[],
): void {
	const [element] = requireElement(editor, id);
	const { urls } = resolveElementReferences(
		element,
		attrKey,
		referenceUrls(editor.children),
	);
	mergeAttrs(editor, id, {
		[attrKey]: serializeReferenceImages(uniq([...urls, ...added])),
	});
}

export function restoreDraft(
	editor: Editor,
	type: MediaDraftType,
	version: Pick<ElementVersion, "inputs">,
): void {
	const draft = requireAsset(editor.children, type);
	HistoryEditor.withoutSaving(editor, () =>
		applyElementVersion(editor, draft.id, version),
	);
}

const newDraftAttributes = (editor: Editor, type: ElementType) =>
	createCanvasElement(type, { defaultModels: editor.defaultModels() })
		.generationAttributes ?? {};

export const isBlankDraft = (editor: Editor, draft: AssetElement): boolean =>
	!getElementBodyText(draft) &&
	isEqual(draft.generationAttributes, newDraftAttributes(editor, draft.type));

/** Back to a blank prompt on the settings a new draft starts with. */
export function clearDraft(editor: Editor, draft: AssetElement): void {
	const inputs = {
		prompt: "",
		attributes: newDraftAttributes(editor, draft.type),
	};
	HistoryEditor.withoutSaving(editor, () =>
		applyElementVersion(editor, draft.id, { inputs }),
	);
}

export function removeAssets(editor: Editor): void {
	Transforms.removeNodes(editor, { at: [], match: isAssetElement });
}

/** Returns what puts it back. */
export function removeAsset(
	editor: Editor,
	type: AssetType,
	name?: string,
): () => void {
	const match = (node: unknown) => isAsset(node, type, name);
	const removed = editor.children.filter(match);
	Transforms.removeNodes(editor, { at: [], match });
	return () => Transforms.insertNodes(editor, removed, { at: [0] });
}

export function addNamedAsset(
	editor: Editor,
	kind: AssetKind,
	name: string,
): void {
	for (const type of ASSET_KIND_SPECS[kind].types)
		ensureAsset(editor, type, name);
}

/** Returns what puts each back where it was. */
export function removeProjectAssets(editor: Editor): () => void {
	const removed = editor.children.flatMap((node, index) =>
		isProjectAsset(node) ? [{ node, index }] : [],
	);
	Transforms.removeNodes(editor, { at: [], match: isProjectAsset });
	return () => {
		for (const { node, index } of removed)
			Transforms.insertNodes(editor, node, { at: [index] });
	};
}

/** Removes everything named `name`, returning what puts it back. */
export function removeNamedAsset(editor: Editor, name: string): () => void {
	const theirs = (node: unknown) => isNamedAsset(node, name);
	const removed = editor.children.filter(theirs);
	Transforms.removeNodes(editor, { at: [], match: theirs });
	return () => Transforms.insertNodes(editor, removed, { at: [0] });
}
