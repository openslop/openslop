import range from "lodash/range";
import { CONTENT_TYPES } from "@/lib/canvas/types";
import {
	DEFAULT_FPS,
	MIN_DURATION_SEC,
	type ResolvedElement,
	type Sequence,
	type RenderLayout,
} from "./types";
import { ASPECT_RATIO_DIMENSIONS } from "../project/aspect-ratio";
import type { VideoSettings } from "../project/video-settings";
import { blankScene } from "./blank-scene";
import { totalDuration } from "./sequences";
import { loopStrideSec } from "./audio-fade";
import { toFrames, toSeconds } from "./frames";
import { transitionOverlapSec } from "./transitions";

export type BuildLayoutOptions = VideoSettings &
	Partial<Pick<RenderLayout, "fps">>;

// Durations accumulated on the frame grid land a few ULPs above a whole frame.
// Without this slack the total ceils into a trailing frame with no content.
const FRAME_EPSILON = 1e-6;

/** Past any real clip: a stored length can be any number, and the timeline draws all of it. */
const LONGEST_CLIP_SEC = 24 * 60 * 60;

/** Each copy is a clip the page draws. Enough to loop a one-second sound through the longest export. */
const MAX_COPIES = 20_000;

const sequenceAt = (
	element: ResolvedElement,
	start: number,
	minDuration: number,
): Sequence => ({
	element,
	start,
	duration: element.trimDurationSec,
	minDuration,
});

type LoopedElement = {
	element: ResolvedElement;
	start: number;
	stride: number;
	cutoff?: number;
};

function layDown(
	{ element, start, stride, cutoff = Infinity }: LoopedElement,
	layoutEnd: number,
	maxCopies: number,
): Sequence[] {
	const end = Math.min(cutoff, layoutEnd);
	const room = end - FRAME_EPSILON - start;
	if (room < 0) return [];
	const fitting = stride > 0 ? Math.floor(room / stride) + 1 : 1;
	return range(Math.min(element.loops, fitting, maxCopies)).map((copy) => {
		const sequence = sequenceAt(element, start + copy * stride, 0);
		if (sequence.start + sequence.duration <= end) return sequence;
		const duration = end - sequence.start;
		return { ...sequence, duration, maxDuration: duration };
	});
}

const isStill = ({ element }: Sequence) =>
	CONTENT_TYPES[element.type].outputKind === "image";

/** A foreground starts a scene, an overlay extends it, a background replaces its type's layer, and an effect starts with its visual or where the speech before it ends. */
export function buildRenderLayout(
	elements: ResolvedElement[],
	{ aspectRatio, fps = DEFAULT_FPS, ...settings }: BuildLayoutOptions,
): RenderLayout {
	// Scenes are laid down one rounded duration at a time while layers are
	// positioned from the accumulated seconds; snapping here keeps them equal.
	const onGrid = (sec: number) => toSeconds(toFrames(sec, fps), fps);
	const transitionDurationSec = onGrid(
		transitionOverlapSec(settings.transitionType),
	);
	const series: Sequence[] = [];
	const looped: LoopedElement[] = [];
	let overlayCursor = 0;
	let overlaySec = 0;

	for (const raw of elements) {
		const element = {
			...raw,
			trimDurationSec: onGrid(Math.min(raw.trimDurationSec, LONGEST_CLIP_SEC)),
			mediaDurationSec: onGrid(raw.mediaDurationSec),
		};
		const stride = onGrid(loopStrideSec(element));
		let current = series.at(-1);
		const cursor = current ? current.start + totalDuration(current) : 0;

		switch (element.role) {
			case "effect":
				looped.push({ element, start: overlayCursor, stride });
				break;
			case "background": {
				const replaced = looped.findLast(
					(earlier) => earlier.element.type === element.type,
				);
				if (replaced) replaced.cutoff = cursor;
				looped.push({ element, start: cursor, stride });
				break;
			}
			case "foreground":
				// TransitionSeries overlaps each sequence with the one before it by the transition.
				overlayCursor = current ? cursor - transitionDurationSec : cursor;
				series.push(sequenceAt(element, overlayCursor, MIN_DURATION_SEC));
				overlaySec = 0;
				break;
			case "overlay":
				if (!current) {
					current = sequenceAt(
						blankScene(element),
						overlayCursor,
						MIN_DURATION_SEC,
					);
					series.push(current);
				}
				overlaySec += element.trimDurationSec;
				current.minDuration = Math.max(current.minDuration, overlaySec);
				looped.push({ element, start: overlayCursor, stride });
				overlayCursor += element.trimDurationSec;
				break;
		}
	}

	const last = series.at(-1);
	const totalDurationSec = last ? last.start + totalDuration(last) : 0;

	const sequences: RenderLayout["sequences"] = {};
	let copiesLeft = MAX_COPIES;
	for (const one of looped) {
		const copies = layDown(one, totalDurationSec, Math.max(1, copiesLeft));
		copiesLeft -= copies.length;
		(sequences[one.element.type] ??= []).push(...copies);
	}

	// Cosmetic only: draws image clips on the timeline across their whole slot
	for (const still of series.filter(isStill))
		still.duration = totalDuration(still);

	return {
		...settings,
		fps,
		...ASPECT_RATIO_DIMENSIONS[aspectRatio].output,
		series,
		sequences,
		totalDurationSec,
		totalFrames: Math.max(2, Math.ceil(totalDurationSec * fps - FRAME_EPSILON)),
		transitionDurationSec,
	};
}
