"use client";

import { findSegmentAtFrame } from "@/lib/render/scene-segments";
import { FRAME_EVENTS, usePlayerValue } from "./use-player-state";
import { useLayout } from "./render-layout-context";

export function useActiveSegment() {
	const { layout, segments } = useLayout();
	return usePlayerValue(
		FRAME_EVENTS,
		(p) => findSegmentAtFrame(segments, p.getCurrentFrame(), layout.fps),
		undefined,
	);
}
