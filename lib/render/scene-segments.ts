import { sceneLabel } from "@/lib/canvas/constants";
import { CONTENT_TYPES, type VisualKind } from "@/lib/canvas/types";
import { mediaUrlAt } from "./clip-trim";
import { toFrames } from "./frames";
import { totalDuration } from "./sequences";
import type { ResolvedElement, RenderLayout } from "./types";

type SeekThumbnail = { url: string; kind: VisualKind };

export type SceneSegment = {
	sceneId: string;
	label: string;
	start: number;
	duration: number;
	thumbnail: SeekThumbnail | null;
};

/** Compared in whole frames, rounded like a seek, so seeking to a segment's start always lands in it. */
export function findSegmentAtFrame(
	segments: SceneSegment[],
	frame: number,
	fps: number,
): SceneSegment | undefined {
	const current = segments.find(
		({ start, duration }) => frame < toFrames(start + duration, fps),
	);
	return current ?? segments.at(-1);
}

/** The scene start to skip to from `frame`, rounded like {@link findSegmentAtFrame}. Back restarts the scene, or in its first second goes to the one before. */
export function findAdjacentSegmentStart(
	segments: SceneSegment[],
	frame: number,
	fps: number,
	direction: -1 | 1,
): number | undefined {
	const starts = segments.map(({ start }) => toFrames(start, fps));
	const current = starts.findLastIndex((start) => start <= frame);
	if (direction === 1) return starts[current + 1];
	const justStarted = frame - starts[current] < fps;
	return starts[justStarted ? Math.max(current - 1, 0) : current];
}

function toThumbnail(element: ResolvedElement): SeekThumbnail | null {
	const { outputKind } = CONTENT_TYPES[element.type];
	if (outputKind === "audio") return null;
	return {
		url: mediaUrlAt(element.url, element.trimStartSec),
		kind: outputKind,
	};
}

/**
 * The seek bar's spans, one per scene. Consecutive scenes overlap by
 * `transitionDurationSec`, so each span is trimmed by that overlap to keep the
 * bar contiguous.
 */
export function buildSceneSegments(layout: RenderLayout): SceneSegment[] {
	const segments: SceneSegment[] = [];
	for (const { element, start, ...slot } of layout.series) {
		const duration = totalDuration(slot);
		const last = segments.at(-1);
		if (last?.sceneId === element.sceneId) {
			last.duration = start + duration - last.start;
			continue;
		}
		if (last)
			last.duration = Math.max(0, last.duration - layout.transitionDurationSec);
		segments.push({
			sceneId: element.sceneId,
			label: sceneLabel(element.sceneNumber),
			start,
			duration,
			thumbnail: toThumbnail(element),
		});
	}
	return segments;
}
