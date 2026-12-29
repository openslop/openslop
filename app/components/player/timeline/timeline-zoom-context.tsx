"use client";

import type { ReactNode } from "react";
import { createRequiredContext } from "@/lib/components/create-required-context";
import { useElementWidth } from "@/lib/components/use-element-width";
import { toSeconds } from "@/lib/render/frames";
import { useLayout } from "../render-layout-context";
import { useReadPlayhead } from "../use-playhead";
import { useTimelineZoom } from "./use-timeline-zoom";

/** Runway past the last tick, so its label isn't cut off by the end. */
export const RULER_TAIL_PX = 32;

function useZoomedViewport() {
	const { layout } = useLayout();
	const readPlayhead = useReadPlayhead();
	const { ref, node, width } = useElementWidth<HTMLDivElement>();
	const zoom = useTimelineZoom(
		layout.totalDurationSec,
		width - RULER_TAIL_PX,
		node,
		() => toSeconds(readPlayhead(), layout.fps),
	);
	return { viewportRef: ref, viewport: node, viewportWidth: width, ...zoom };
}

const [TimelineZoomContext, useTimelineZoomContext] = createRequiredContext<
	ReturnType<typeof useZoomedViewport>
>("TimelineZoomContext");
export { useTimelineZoomContext };

export function TimelineZoomProvider({ children }: { children: ReactNode }) {
	return (
		<TimelineZoomContext value={useZoomedViewport()}>
			{children}
		</TimelineZoomContext>
	);
}
