"use client";

import { useEffect } from "react";
import { usePlayingElementsStore } from "@/app/components/scene-selection/playing-elements-context";
import { playingElementIds } from "@/lib/render/sequences";
import { FRAME_EVENTS, usePlayerValue } from "./use-player-state";
import { useLayout } from "./render-layout-context";

/** Joins the playing ids into one string, so a new frame with the same ids causes no re-render. */
export function PlayingElementsSync() {
	const { layout } = useLayout();
	const store = usePlayingElementsStore();
	const playingIds = usePlayerValue(
		FRAME_EVENTS,
		(p) => playingElementIds(layout, p.getCurrentFrame()).join(" "),
		"",
	);

	useEffect(() => {
		store.setState(new Set(playingIds.split(" ").filter(Boolean)), true);
	}, [playingIds, store]);

	useEffect(() => () => store.setState(new Set(), true), [store]);

	return null;
}
