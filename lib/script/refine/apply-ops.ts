import compact from "lodash/compact";
import { Editor, Node, Path, Transforms } from "slate";
import { setAsset } from "@/lib/canvas/asset-ops";
import { findAsset, kindOfName, kindOfType } from "@/lib/canvas/assets";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { attributeSchemaFor } from "@/lib/canvas/element-connector";
import {
	findElementById,
	mergeAttrs,
	updateElementText,
	withAttrs,
	type AttributeChanges,
} from "@/lib/canvas/editor-ops";
import { isAssetElement, isContentElement } from "@/lib/canvas/guards";
import { newElementAttributes } from "@/lib/canvas/create-canvas-element";
import { insertElement } from "@/lib/canvas/insert-element";
import { insertScene } from "@/lib/canvas/insert-scene";
import { getContentElements } from "@/lib/canvas/scenes";
import {
	connectorOf,
	ownsModel,
	type AssetType,
	type CanvasElement,
	type ElementType,
} from "@/lib/canvas/types";
import { hasModel } from "@/lib/connectors/models";
import { MODEL_REF_KEYS } from "@/lib/connectors/types";
import type { RefineOp } from "./types";

export type RefineOpResult =
	| { ok: true; inserted: string[] }
	| { ok: false; reason: string };

export type RefineReport = {
	applied: number;
	failures: string[];
	inserted: string[];
};

const OK: RefineOpResult = { ok: true, inserted: [] };

/** Every one of `edits` the schema of the element's edited `attributes` never offers. */
function attributeProblem(
	type: ElementType,
	edits: AttributeChanges,
	attributes: Record<string, string>,
): string | undefined {
	const schema = attributeSchemaFor(type, attributes);
	const misses = Object.entries(withAttrs({}, edits))
		.filter(([key, value]) => !schema.offers(key, value))
		.map(([key, value]) => `${key} "${value}"`);
	return misses.length > 0
		? `${type} offers no ${misses.join(", ")}`
		: undefined;
}

/** Provider and model only mean something as a pair, so naming either checks both. */
function modelProblem(
	type: ElementType,
	edits: AttributeChanges,
	attributes: Record<string, string>,
): string | undefined {
	const connector = connectorOf(type);
	const namesModel = MODEL_REF_KEYS.some((key) => key in edits);
	if (!connector || !ownsModel(type) || !namesModel) return undefined;
	return hasModel(connector, attributes)
		? undefined
		: `no such ${type} model; set provider and model to a pair from list_models`;
}

/** A named asset needs a name no other kind already holds. */
function nameProblem(
	editor: Editor,
	type: AssetType,
	name: string | undefined,
): string | undefined {
	const kind = kindOfType(type);
	if (!kind) return undefined;
	if (!name) return `${type} needs a name`;
	const taken = kindOfName(editor.children, name);
	return taken && taken !== kind ? `${name} is already a ${taken}` : undefined;
}

function renameProblem(
	element: CanvasElement,
	name: string | null | undefined,
): string | undefined {
	return isAssetElement(element) &&
		name !== undefined &&
		name !== flatAttributes(element).name
		? `an asset's name never changes; remove "${element.id}" and create it again with an asset op`
		: undefined;
}

function refusal(problems: (string | undefined)[]): RefineOpResult | undefined {
	const reasons = compact(problems);
	return reasons.length > 0
		? { ok: false, reason: reasons.join("; ") }
		: undefined;
}

function applyOp(editor: Editor, op: RefineOp): RefineOpResult {
	switch (op.op) {
		case "insert":
			return applyInsert(editor, op);
		case "asset":
			return applyAsset(editor, op);
		case "remove":
			return applyRemove(editor, op);
		case "move":
			return applyMove(editor, op);
		case "set":
			return applySet(editor, op);
	}
}

export function applyRefineOp(editor: Editor, op: RefineOp): RefineOpResult {
	let result = OK;
	Editor.withoutNormalizing(editor, () => {
		result = applyOp(editor, op);
	});
	return result.ok
		? result
		: { ok: false, reason: `${op.op}: ${result.reason}` };
}

/** Applies a turn's ops in order; a failed op is reported, never rolled back. */
export function applyRefineOps(editor: Editor, ops: RefineOp[]): RefineReport {
	const results = ops.map((op) => applyRefineOp(editor, op));
	return {
		applied: results.filter((result) => result.ok).length,
		failures: results.flatMap((result) => (result.ok ? [] : [result.reason])),
		inserted: results.flatMap((result) => (result.ok ? result.inserted : [])),
	};
}

function resolveInsertPath(
	editor: Editor,
	op: Pick<Extract<RefineOp, { op: "insert" }>, "anchor_id" | "position">,
): Path | null {
	const before = op.position === "before";
	const anchorId =
		op.anchor_id || getContentElements(editor.children).at(before ? 0 : -1)?.id;
	if (!anchorId) return [editor.children.length, 0];
	const entry = findElementById(editor, anchorId);
	if (!entry || !isContentElement(entry[0])) return null;
	return before ? entry[1] : Path.next(entry[1]);
}

function applyInsert(
	editor: Editor,
	op: Extract<RefineOp, { op: "insert" }>,
): RefineOpResult {
	const refused = refusal(
		op.elements.flatMap(({ type, attrs = {} }) => [
			attributeProblem(
				type,
				attrs,
				newElementAttributes(type, attrs, editor.defaultModels()),
			),
			modelProblem(type, attrs, attrs),
		]),
	);
	if (refused) return refused;

	const at = resolveInsertPath(editor, op);
	if (!at) {
		return { ok: false, reason: `no element "${op.anchor_id}" to anchor on` };
	}

	const sceneAt = Path.parent(at);
	if (!Node.has(editor, sceneAt)) insertScene(editor, sceneAt, []);

	let path = at;
	const inserted: string[] = [];
	for (const { type, attrs, text } of op.elements) {
		inserted.push(insertElement(editor, type, path, { attrs, text }));
		path = Path.next(path);
	}
	return { ok: true, inserted };
}

function applyAsset(
	editor: Editor,
	{ type, attrs = {}, text }: Extract<RefineOp, { op: "asset" }>,
): RefineOpResult {
	const existing = findAsset(editor.children, type, attrs.name);
	const attributes = existing
		? withAttrs(flatAttributes(existing), attrs)
		: newElementAttributes(type, attrs, editor.defaultModels());
	const refused = refusal([
		attributeProblem(type, attrs, attributes),
		modelProblem(type, attrs, existing ? attributes : attrs),
		nameProblem(editor, type, attrs.name),
	]);
	if (refused) return refused;

	setAsset(editor, type, attrs.name, { attrs, text: text || undefined });
	return OK;
}

function applyRemove(
	editor: Editor,
	op: Extract<RefineOp, { op: "remove" }>,
): RefineOpResult {
	const entry = findElementById(editor, op.id);
	if (!entry) return { ok: false, reason: `no element "${op.id}"` };
	Transforms.removeNodes(editor, { at: entry[1] });
	return OK;
}

function applyMove(
	editor: Editor,
	op: Extract<RefineOp, { op: "move" }>,
): RefineOpResult {
	const entry = findElementById(editor, op.id);
	if (!entry || !isContentElement(entry[0]))
		return { ok: false, reason: `no script element "${op.id}"` };

	const slot = resolveInsertPath(editor, op);
	if (!slot) {
		return { ok: false, reason: `no element "${op.anchor_id}" to anchor on` };
	}

	const [node, at] = entry;
	// Slate reads a move's destination as counted without the moved node.
	const to =
		Path.transform(slot, { type: "remove_node", path: at, node }) ?? at;
	Transforms.moveNodes(editor, { at, to });
	return OK;
}

function applySet(
	editor: Editor,
	op: Extract<RefineOp, { op: "set" }>,
): RefineOpResult {
	const entry = findElementById(editor, op.id);
	if (!entry) return { ok: false, reason: `no element "${op.id}"` };
	const [found] = entry;
	const edits = op.attrs ?? {};
	const attributes = withAttrs(flatAttributes(found), edits);
	const refused = refusal([
		renameProblem(found, edits.name),
		attributeProblem(found.type, edits, attributes),
		modelProblem(found.type, edits, attributes),
	]);
	if (refused) return refused;
	if (op.attrs) mergeAttrs(editor, op.id, op.attrs);
	if (op.text !== undefined) updateElementText(editor, op.id, op.text);
	return OK;
}
