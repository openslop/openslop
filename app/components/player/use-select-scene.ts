"use client";

import { scrollToScene } from "@/app/components/canvas/utils/scroll-to";
import { useSetActiveSceneId } from "@/app/components/scene-selection/active-scene-context";
import { clamp } from "@/lib/utils";
import { toFrames } from "@/lib/render/frames";
import { usePlayerScrub } from "./use-player-scrub";
import { useLayout } from "./render-layout-context";

/** A scene with nothing on the timeline yet has no start, so it is selected without seeking. */
export function useSelectScene() {
	const { layout } = useLayout();
	const setActiveSceneId = useSetActiveSceneId();
	const scrub = usePlayerScrub();

	return (sceneId: string, startSec: number | null) => {
		setActiveSceneId(sceneId);
		scrollToScene(sceneId);
		if (startSec === null) return;
		scrub.start();
		scrub.seekTo(
			toFrames(clamp(startSec, 0, layout.totalDurationSec), layout.fps),
		);
		scrub.end();
	};
}
