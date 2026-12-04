"use client";

import { useEffect } from "react";
import { useSetActiveSceneId } from "@/app/components/scene-selection/active-scene-context";
import { usePlayingElementsStore } from "@/app/components/scene-selection/playing-elements-context";
import { playingElementIds } from "@/lib/render/sequences";
import { useAutoScroll } from "@/app/components/scene-selection/auto-scroll-context";
import { scrollToScene } from "@/app/components/canvas/utils/scroll-to";
import {
	FRAME_EVENTS,
	usePlayerPlaying,
	usePlayerValue,
} from "./use-player-state";
import { useActiveSegmentIndex } from "./use-active-segment-index";
import { useLayout } from "./render-layout-context";

/** The elements under the playhead, kept in their store; a space-joined key, so a frame that changes nothing changes nothing. */
function usePlayingElementsSync() {
	const { layout } = useLayout();
	const store = usePlayingElementsStore();
	const playing = usePlayerValue(
		FRAME_EVENTS,
		(p) => playingElementIds(layout, p.getCurrentFrame()).join(" "),
		"",
	);

	useEffect(() => {
		store.setState(new Set(playing.split(" ").filter(Boolean)), true);
	}, [playing, store]);

	useEffect(() => () => store.setState(new Set(), true), [store]);
}

/** Owns the frame subscription, so crossing a scene boundary re-renders this leaf instead of the Remotion player beside it. */
export function ActiveSceneSync() {
	usePlayingElementsSync();
	const { segments } = useLayout();
	const setActiveSceneId = useSetActiveSceneId();
	const { enabled: autoScrollEnabled } = useAutoScroll();
	const playing = usePlayerPlaying();
	const activeIndex = useActiveSegmentIndex();
	const activeId = segments[activeIndex]?.sceneId ?? null;

	useEffect(() => {
		setActiveSceneId(activeId);
	}, [activeId, setActiveSceneId]);

	useEffect(() => {
		if (autoScrollEnabled && playing && activeId) scrollToScene(activeId);
	}, [activeId, autoScrollEnabled, playing]);

	useEffect(() => () => setActiveSceneId(null), [setActiveSceneId]);

	return null;
}
