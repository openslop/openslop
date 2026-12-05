import { frameSpan, toFrames } from "./frames";
import type { RenderLayout, Sequence } from "./types";

export const allSequences = ({
	series,
	sequences,
}: Pick<RenderLayout, "series" | "sequences">): Sequence[] => [
	...series,
	...Object.values(sequences).flatMap((list) => list ?? []),
];

/** How long past what plays its slot stays open. */
export const extensionDuration = (
	{ minDuration }: Pick<Sequence, "minDuration">,
	duration: number,
): number => Math.max(0, minDuration - duration);

/** The whole slot: what plays and its extension. */
export const totalDuration = ({
	duration,
	minDuration,
}: Pick<Sequence, "duration" | "minDuration">): number =>
	Math.max(duration, minDuration);

/** The frame where an element's slot opens, or undefined if the layout has no slot for it. */
export const elementStartFrame = (
	layout: Pick<RenderLayout, "series" | "sequences" | "fps">,
	elementId: string,
): number | undefined => {
	const sequence = allSequences(layout).find(
		({ element }) => element.id === elementId,
	);
	if (!sequence) return undefined;
	return toFrames(sequence.start, layout.fps);
};

/** Rounds each slot to frames like the seek bar, so both agree on what is playing. */
export const playingElementIds = (
	layout: Pick<RenderLayout, "series" | "sequences" | "fps">,
	frame: number,
): string[] =>
	allSequences(layout)
		.filter((sequence) => {
			const { from, durationInFrames } = frameSpan(
				sequence.start,
				totalDuration(sequence),
				layout.fps,
			);
			return from <= frame && frame < from + durationInFrames;
		})
		.map(({ element }) => element.id);
