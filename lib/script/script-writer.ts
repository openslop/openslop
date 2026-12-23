import { Transforms, type Editor } from "slate";
import {
	findAsset,
	getAssets,
	kindOfType,
	nameProblem,
} from "@/lib/canvas/assets";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { findElementById, updateElementText } from "@/lib/canvas/editor-ops";
import { isAssetType, isContentType } from "@/lib/canvas/guards";
import {
	OSMLStreamParser,
	type OSMLElement,
} from "@/lib/canvas/osml-stream-parser";
import { isScene } from "@/lib/canvas/scenes";
import { isMediaDraftType, type AssetType } from "@/lib/canvas/types";

const clearScript = (editor: Editor) =>
	Transforms.removeNodes(editor, { at: [], match: isScene });

const isNewAsset = (editor: Editor, type: AssetType, name?: string): boolean =>
	!isMediaDraftType(type) &&
	!nameProblem(editor.children, type, name) &&
	!findAsset(editor.children, type, kindOfType(type) && name);

function placeFor(
	editor: Editor,
	{ type, attrs, text }: OSMLElement,
): number | undefined {
	if (isContentType(type)) return text ? editor.children.length : undefined;
	return isAssetType(type) && isNewAsset(editor, type, attrs.name)
		? getAssets(editor.children).length
		: undefined;
}

/** Called with a script element's canvas id once its close tag lands, with the element already on the canvas. */
export type OnElementComplete = (id: string) => void;

/** Clears the canvas's script, keeping its assets, then writes OSML onto it as it arrives, each element growing as its text streams in. */
export function createScriptWriter(
	editor: Editor,
	onComplete?: OnElementComplete,
): (chunk: string) => void {
	clearScript(editor);
	const parser = new OSMLStreamParser();
	const written = new Map<OSMLElement, string>();

	const write = (element: OSMLElement) => {
		const { type, attrs, text } = element;
		const id = written.get(element);
		if (id) {
			if (findElementById(editor, id)) updateElementText(editor, id, text);
			return;
		}

		const at = placeFor(editor, element);
		if (at === undefined) return;
		const node = createCanvasElement(type, {
			attrs,
			text,
			defaultModels: editor.defaultModels(),
		});
		written.set(element, node.id);
		Transforms.insertNodes(editor, node, { at: [at] });
	};

	const settle = (element: OSMLElement) => {
		const id = written.get(element);
		if (id && element.status === "complete" && isContentType(element.type))
			onComplete?.(id);
	};

	return (chunk) =>
		parser.appendChunk(chunk).forEach((element) => {
			write(element);
			settle(element);
		});
}

export type ScriptSink = { write: (chunk: string) => void; flush: () => void };

// One Slate change per token falls behind the stream, and a throw inside the timer would escape the caller.
function batchWrites(write: (chunk: string) => void): ScriptSink {
	const pending: string[] = [];
	let failure: unknown;
	const drain = () => {
		try {
			const text = pending.splice(0).join("");
			if (text) write(text);
		} catch (error) {
			failure ??= error;
		}
	};
	const rethrow = () => {
		if (failure) throw failure;
	};
	return {
		write: (chunk) => {
			rethrow();
			if (pending.length === 0) setTimeout(drain);
			pending.push(chunk);
		},
		flush: () => {
			drain();
			rethrow();
		},
	};
}

/** A script writer whose chunks land once per turn of the event loop, flushed when the stream ends. */
export const createScriptSink = (
	editor: Editor,
	onComplete?: OnElementComplete,
): ScriptSink => batchWrites(createScriptWriter(editor, onComplete));
