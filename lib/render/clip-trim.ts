import type { Caption } from "@remotion/captions";
import { clamp } from "@/lib/utils";
import { isBlankScene } from "./blank-scene";
import {
	MIN_DURATION_SEC,
	FPS,
	type ResolvedElement,
	type Sequence,
	type Trim,
} from "./types";

export type TrimEdge = "start" | "end";

/** The words a clip shows, from its trim start. */
type TrimmedCaptions = {
	firstWordIndex: number;
	words: Caption[];
};

export const mediaUrlAt = (url: string, sec: number): string =>
	sec > 0 ? `${url}#t=${sec}` : url;

const hasNoMedia = (mediaDurationSec: number): boolean =>
	mediaDurationSec === 0;

/** The blank scene stands in for no element, so nothing can store its trim. */
export function trimmableEdges(element: ResolvedElement): TrimEdge[] {
	if (isBlankScene(element)) return [];
	return hasNoMedia(element.mediaDurationSec) ? ["end"] : ["start", "end"];
}

/** The shortest a trim leaves a clip: the minimum, or the whole of media shorter than that. */
const minTrimSec = (mediaDurationSec: number) =>
	Math.min(MIN_DURATION_SEC, mediaDurationSec);

/** A clip plays from its in-point to its out-point, or to the end of its media by default; a still holds until its out-point. */
export function trimClip(
	mediaDurationSec: number,
	startSec: number,
	endSec?: number,
): Trim {
	if (hasNoMedia(mediaDurationSec))
		return { trimStartSec: 0, trimDurationSec: endSec ?? 0 };
	const minSec = minTrimSec(mediaDurationSec);
	const trimStartSec = clamp(startSec, 0, mediaDurationSec - minSec);
	const trimEndSec = clamp(
		endSec ?? mediaDurationSec,
		trimStartSec + minSec,
		mediaDurationSec,
	);
	return { trimStartSec, trimDurationSec: trimEndSec - trimStartSec };
}

/** Where the clip opens in its media, and how long it plays there. */
export const playedTrim = ({ element, duration }: Sequence): Trim => ({
	trimStartSec: element.trimStartSec,
	trimDurationSec: duration,
});

/** Trim points round to the hundredth and durations to the frame, so a cut on a word's edge can land just inside it. */
const roundingMs = ({ startMs, endMs }: Caption): number =>
	Math.min(1000 / FPS, (endMs - startMs) / 2);

/** The words spoken inside the clip, timed from its trim start, and where they sit among the element's own. */
export function trimCaptions(
	captions: Caption[],
	{ trimStartSec, trimDurationSec }: Trim,
): TrimmedCaptions {
	const trimStartMs = trimStartSec * 1000;
	const trimDurationMs = trimDurationSec * 1000;
	const trimEndMs = trimStartMs + trimDurationMs;
	const firstWordIndex = captions.filter(
		(caption) => caption.startMs < trimStartMs - roundingMs(caption),
	).length;
	const end = captions.filter(
		(caption) => caption.endMs <= trimEndMs + roundingMs(caption),
	).length;
	const inClip = (ms: number) => clamp(ms - trimStartMs, 0, trimDurationMs);
	return {
		firstWordIndex,
		words: captions.slice(firstWordIndex, end).map((caption) => ({
			...caption,
			startMs: inClip(caption.startMs),
			endMs: inClip(caption.endMs),
		})),
	};
}

/** A still holds as long as it's dragged, but never less than its scene needs. */
const endRange = (element: ResolvedElement, minDuration: number) =>
	hasNoMedia(element.mediaDurationSec)
		? { minSec: minDuration, maxSec: Infinity }
		: {
				minSec: minTrimSec(element.mediaDurationSec),
				maxSec: element.mediaDurationSec - element.trimStartSec,
			};

/** One edge moves, inside the media if it has any and the minimum from the other, and never past where the layout cuts it. */
export function trimEdge(
	{ element, duration, minDuration, maxDuration = Infinity }: Sequence,
	edge: TrimEdge,
	deltaSec: number,
): Trim {
	const { trimStartSec, trimDurationSec, mediaDurationSec } = element;
	if (edge === "end") {
		const { minSec, maxSec } = endRange(element, minDuration);
		return {
			trimStartSec,
			trimDurationSec: Math.min(
				clamp(duration + deltaSec, minSec, maxSec),
				maxDuration,
			),
		};
	}
	const minSec = minTrimSec(mediaDurationSec);
	const shift = clamp(
		deltaSec,
		-trimStartSec,
		Math.max(0, trimDurationSec - minSec),
	);
	return {
		trimStartSec: trimStartSec + shift,
		trimDurationSec: Math.min(trimDurationSec - shift, maxDuration),
	};
}

export const trimPointSec = (
	{ trimStartSec, trimDurationSec }: Trim,
	edge: TrimEdge,
): number => (edge === "start" ? trimStartSec : trimStartSec + trimDurationSec);
