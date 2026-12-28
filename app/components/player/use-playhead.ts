"use client";

import { useStore } from "zustand";
import { usePlayerControl } from "./player-control-context";
import { useLayout } from "./render-layout-context";

/** Kept inside the video, which can get shorter while no player is mounted. */
export function useReadPlayhead(): () => number {
	const { playhead } = usePlayerControl();
	const { layout } = useLayout();
	return () => Math.min(playhead.getState(), layout.totalFrames - 1);
}

export function usePlayhead<T>(select: (frame: number) => T): T {
	const { playhead } = usePlayerControl();
	const readPlayhead = useReadPlayhead();
	return useStore(playhead, () => select(readPlayhead()));
}
