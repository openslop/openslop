import { Editor, Transforms, type Element } from "slate";
import {
	SCENE_TYPE,
	type ContentElement,
	type CanvasEditor,
	type Scene,
} from "@/lib/canvas/types";
import { isScene } from "@/lib/canvas/scenes";
import { ZERO_WIDTH_SPACE } from "../constants";
import { element } from "./_assets";

export const content = (
	type: ContentElement["type"],
	id: string = type,
	text = "",
): ContentElement => ({
	id,
	type,
	children: [{ id: `${id}-t`, text }],
});

/** Mirrors `createCanvasElement`: a caret marker leaf, then the body. */
export const markedContent = (
	type: ContentElement["type"],
	id: string,
	text = "",
	attributes: Record<string, string> = {},
): ContentElement => {
	const unmarked = element(id, type, text, attributes);
	return {
		...unmarked,
		children: [{ id: `${id}-m`, text: ZERO_WIDTH_SPACE }, ...unmarked.children],
	};
};

export const scene = (children: ContentElement[], id = "s"): Scene => ({
	id,
	type: SCENE_TYPE,
	children,
});

/** Leaves the editor normalized with a caret, the state plugins assume they run in. */
export function seedScene(editor: CanvasEditor, node: Scene): void {
	Editor.withoutNormalizing(editor, () => {
		Transforms.insertNodes(editor, node);
	});
	Editor.normalize(editor, { force: true });
	Transforms.select(editor, Editor.end(editor, []));
}

/** The element types of each scene, with a root node outside any scene marked `!`. */
export function shape(editor: Editor): string[][] {
	return editor.children.map((s) =>
		isScene(s) ? s.children.map((c) => c.type) : [`!${(s as Element).type}`],
	);
}

export function fakeDataTransfer(
	initial: Record<string, string> = {},
): DataTransfer {
	const store = { ...initial };
	return {
		getData: (format: string) => store[format] ?? "",
		setData: (format: string, value: string) => {
			store[format] = value;
		},
	} as unknown as DataTransfer;
}
