"use client";

import { useEffect } from "react";
import { usePlayingElementsStore } from "@/app/components/scene-selection/playing-elements-context";
import { playingElementIds } from "@/lib/render/sequences";
import { usePlayhead } from "./use-playhead";
import { useLayout } from "./render-layout-context";

/** Joins the playing ids into one string, so a new frame with the same ids causes no re-render. */
export function PlayingElementsSync() {
	const { layout } = useLayout();
	const store = usePlayingElementsStore();
	const playing = usePlayhead((frame) =>
		playingElementIds(layout, frame).join(" "),
	);

	useEffect(() => {
		store.setState(new Set(playing.split(" ").filter(Boolean)), true);
	}, [playing, store]);

	useEffect(() => () => store.setState(new Set(), true), [store]);

	return null;
}
