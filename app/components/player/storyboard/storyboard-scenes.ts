import { isForeground } from "@/lib/canvas/guards";
import type { ContentElement, Scene } from "@/lib/canvas/types";
import type { SceneSegment } from "@/lib/render/scene-segments";

export type StoryboardItem = {
	scene: Scene;
	sceneNumber: number;
	foreground: ContentElement | null;
	/** Seek target, or null while the scene has nothing on the timeline yet. */
	start: number | null;
};

/** Unlike the seek bar, a scene with no segment yet is kept as a placeholder. */
export function buildStoryboardItems(
	scenes: Scene[],
	segments: SceneSegment[],
): StoryboardItem[] {
	const startBySceneId = new Map(
		segments.map(({ sceneId, start }) => [sceneId, start]),
	);
	return scenes.map((scene, index) => ({
		scene,
		sceneNumber: index + 1,
		foreground: scene.children.find(isForeground) ?? null,
		start: startBySceneId.get(scene.id) ?? null,
	}));
}
