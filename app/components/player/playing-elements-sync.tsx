"use client";

import { useEffect } from "react";
import { usePlayingElementsStore } from "@/app/components/scene-selection/playing-elements-context";
import { playingElementIds } from "@/lib/render/sequences";
import { FRAME_EVENTS, usePlayerValue } from "./use-player-state";
import { useLayout } from "./render-layout-context";

/** Keys the playing set as a space-joined string, so a frame that changes nothing re-renders nothing. */
export function PlayingElementsSync() {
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

	return null;
}
