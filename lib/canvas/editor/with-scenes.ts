import { Transforms, Path, Node, NodeEntry } from "slate";
import { CanvasEditor, Scene, SCENE_TYPE } from "@/lib/canvas/types";
import { isScene } from "@/lib/canvas/scenes";
import { isContentElement, isForeground } from "@/lib/canvas/guards";
import { makeNodeId } from "@/lib/canvas/node-utils";

/** Returns true when the rule applied a transform and normalization should restart. */
type SceneRule = (editor: CanvasEditor, entry: NodeEntry) => boolean;

const adoptIntoPreviousScene: SceneRule = (editor, [node, path]) => {
	if (!isContentElement(node) || !Path.hasPrevious(path)) return false;
	const previousPath = Path.previous(path);
	const previousScene = Node.getIf(editor, previousPath);
	if (!isScene(previousScene)) return false;
	Transforms.moveNodes(editor, {
		at: path,
		to: [...previousPath, previousScene.children.length],
	});
	return true;
};

const wrapOrphanContent: SceneRule = (editor, [node, path]) => {
	if (!isContentElement(node)) return false;
	const wrapper: Scene = {
		id: makeNodeId(),
		type: SCENE_TYPE,
		children: [],
	};
	Transforms.wrapNodes(editor, wrapper, { at: path });
	return true;
};

// Must precede Slate's default normalizer, which would otherwise insert a text
// child into the empty scene and violate Scene.children.
const removeEmptyScene: SceneRule = (editor, [node, path]) => {
	if (!isScene(node) || node.children.length > 0) return false;
	Transforms.removeNodes(editor, { at: path });
	return true;
};

const splitExtraForeground: SceneRule = (editor, [node, path]) => {
	if (!isScene(node)) return false;
	const firstForeground = node.children.findIndex(isForeground);
	const secondForeground = node.children.findIndex(
		(child, index) => index > firstForeground && isForeground(child),
	);
	if (secondForeground === -1) return false;
	Transforms.splitNodes(editor, {
		at: [...path, secondForeground],
		match: isScene,
	});
	return true;
};

// Slate normalizes the root last, so the direction never depends on which scene changed.
const mergeForegroundlessScene: SceneRule = (editor, [, path]) => {
	if (path.length > 0) return false;
	const { children } = editor;
	const foregroundless = children.findIndex(
		(node) => isScene(node) && !node.children.some(isForeground),
	);
	if (foregroundless < 0) return false;
	const mergeAt = isScene(children[foregroundless - 1])
		? foregroundless
		: foregroundless + 1;
	if (!isScene(children[mergeAt])) return false;
	Transforms.mergeNodes(editor, { at: [mergeAt] });
	return true;
};

// Order is load-bearing: each rule assumes the ones above it did not apply.
const SCENE_RULES: readonly SceneRule[] = [
	adoptIntoPreviousScene,
	wrapOrphanContent,
	removeEmptyScene,
	splitExtraForeground,
	mergeForegroundlessScene,
];

export const withScenes = (editor: CanvasEditor): CanvasEditor => {
	const { normalizeNode } = editor;

	editor.normalizeNode = (entry) => {
		const [, path] = entry;
		if (path.length <= 1 && SCENE_RULES.some((rule) => rule(editor, entry)))
			return;
		return normalizeNode(entry);
	};

	return editor;
};
