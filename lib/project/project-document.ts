import omit from "lodash/omit";
import type { Editor } from "slate";
import { serializeOSMLWithScenes } from "@/lib/canvas/osml-serializer";
import { getContentElements } from "@/lib/canvas/scenes";
import type { GenerationQueue } from "@/lib/generation/queue";
import { applyScriptToEditor } from "./apply-script";
import type { SavedProject } from "./saved-project";
import { extractStoreSnapshot, type ProjectStore } from "./store";
import { pickThumbnailUrl } from "./thumbnail";

export const UNTITLED_PROJECT = "Untitled";

/** What the project row stores beside the content, derived from it. */
export type ProjectMeta = { name: string; thumbnail_url: string | null };

export interface ProjectDocument {
	read(): SavedProject;
	write(content: SavedProject): void;
	meta(): ProjectMeta;
}

/** The canvas, settings and results move as one unit, so a canvas version is never half applied. */
export function createProjectDocument({
	editor,
	store,
	queue,
}: {
	editor: Editor;
	store: ProjectStore;
	queue: GenerationQueue;
}): ProjectDocument {
	return {
		read: () => ({
			script: serializeOSMLWithScenes(editor.children),
			store: extractStoreSnapshot(store),
			generation: queue.outcomes(),
		}),

		write: (content) => {
			// The script is read on the project's pinned models, so they land first.
			// YOLO mode is permission to spend, so an old version never brings it back.
			store.setState(omit(content.store, "yoloMode"));
			applyScriptToEditor(editor, content.script);
			queue.replaceOutcomes(content.generation);
		},

		meta: () => ({
			name: store.getState().title.trim() || UNTITLED_PROJECT,
			thumbnail_url: pickThumbnailUrl(
				getContentElements(editor.children),
				queue,
			),
		}),
	};
}
