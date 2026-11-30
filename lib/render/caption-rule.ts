import {
	groupIntoLines,
	type CaptionLine,
} from "@/lib/captions/caption-layout";
import { playedTrim, trimCaptions } from "./clip-trim";
import { allSequences } from "./sequences";
import type { RenderLayout, Sequence } from "./types";

export type CaptionSequence = Sequence & {
	/** Timed from the element's start, as its words are. */
	line: CaptionLine;
};

const sceneIdsOf = (sequences: Sequence[]) =>
	new Set(sequences.map(({ element }) => element.sceneId));

const isVideoInSpeechCaptionedScene = (
	{ element }: Sequence,
	speechCaptionedScenes: Set<string>,
) => element.type === "video" && speechCaptionedScenes.has(element.sceneId);

function captionLines(sequence: Sequence, lineMs: number): CaptionSequence[] {
	const { element, start } = sequence;
	if (!element.captions) return [];
	const { trimIndexOffset, words } = trimCaptions(
		element.captions,
		playedTrim(sequence),
	);
	return groupIntoLines(words, lineMs, trimIndexOffset).map((line) => ({
		element,
		line,
		start: start + line.startMs / 1000,
		duration: line.durationMs / 1000,
		minDuration: 0,
	}));
}

export function layoutCaptions(
	layout: Pick<
		RenderLayout,
		"series" | "sequences" | "captions" | "captionStyle"
	>,
): CaptionSequence[] {
	if (!layout.captions) return [];
	const sequences = allSequences(layout);
	const speechCaptionedScenes = sceneIdsOf(
		sequences.filter(
			({ element }) => element.captions && element.type === "speech",
		),
	);
	return sequences
		.filter(
			(sequence) =>
				!isVideoInSpeechCaptionedScene(sequence, speechCaptionedScenes),
		)
		.flatMap((sequence) => captionLines(sequence, layout.captionStyle.lineMs))
		.sort((a, b) => a.start - b.start);
}
