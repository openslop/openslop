"use client";

import { findSegmentAtFrame } from "@/lib/render/scene-segments";
import { usePlayhead } from "./use-playhead";
import { useLayout } from "./render-layout-context";

export function useActiveSegment() {
	const { layout, segments } = useLayout();
	return usePlayhead((frame) =>
		findSegmentAtFrame(segments, frame, layout.fps),
	);
}
