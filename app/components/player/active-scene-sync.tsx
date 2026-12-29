"use client";

import { useEffect } from "react";
import { useSetActiveSceneId } from "@/app/components/scene-selection/active-scene-context";
import { useAutoScroll } from "@/app/components/scene-selection/auto-scroll-context";
import { scrollToScene } from "@/app/components/canvas/utils/scroll-to";
import { usePlayerPlaying } from "./use-player-state";
import { useActiveSegment } from "./use-active-segment";

/** Owns the frame subscription, so crossing a scene boundary re-renders this leaf instead of the Remotion player beside it. */
export function ActiveSceneSync() {
	const setActiveSceneId = useSetActiveSceneId();
	const { enabled: autoScrollEnabled } = useAutoScroll();
	const playing = usePlayerPlaying();
	const activeId = useActiveSegment()?.sceneId ?? null;

	useEffect(() => {
		setActiveSceneId(activeId);
	}, [activeId, setActiveSceneId]);

	useEffect(() => {
		if (autoScrollEnabled && playing && activeId) scrollToScene(activeId);
	}, [activeId, autoScrollEnabled, playing]);

	useEffect(() => () => setActiveSceneId(null), [setActiveSceneId]);

	return null;
}
