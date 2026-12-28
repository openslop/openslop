import { Transforms, type Editor, type Path } from "slate";
import { createCanvasElement } from "./create-canvas-element";
import { makeNodeId } from "./node-utils";
import { SCENE_TYPE, type ContentElement, type Scene } from "./types";

/** The foreground a new scene starts with; `withScenes` drops one without it. */
const NEW_SCENE_ELEMENT = "image";

export function insertScene(
	editor: Editor,
	at: Path,
	children: ContentElement[] = [
		createCanvasElement(NEW_SCENE_ELEMENT, {
			defaultModels: editor.defaultModels(),
		}),
	],
): string {
	const scene: Scene = { id: makeNodeId(), type: SCENE_TYPE, children };
	Transforms.insertNodes(editor, scene, { at });
	return scene.id;
}
