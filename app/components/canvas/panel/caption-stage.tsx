"use client";

import { useEffect, useState } from "react";
import { CaptionOverlay } from "@/components/captions/caption-overlay";
import { groupIntoLines, wordsAt } from "@/lib/captions/caption-layout";
import type { Caption } from "@remotion/captions";
import type { CaptionStyle } from "@/lib/captions/caption-style";
import { toCaption } from "@/lib/captions/word-captions";

const SAMPLE_WORD_SEC = 0.42;

/** Stand-in speech, its words evenly spaced. */
const sampleCaptions = (sentence: string): Caption[] =>
	sentence
		.split(" ")
		.map((word, index) =>
			toCaption(word, index * SAMPLE_WORD_SEC, (index + 1) * SAMPLE_WORD_SEC),
		);

/** Advances through `wordCount` words on a loop while `playing`. */
function useCaptionCycle(wordCount: number, playing: boolean): number {
	const [index, setIndex] = useState(0);
	const [wasPlaying, setWasPlaying] = useState(playing);

	if (wasPlaying !== playing) {
		setWasPlaying(playing);
		setIndex(0);
	}

	useEffect(() => {
		if (
			!playing ||
			window.matchMedia("(prefers-reduced-motion: reduce)").matches
		)
			return;

		const id = setInterval(
			() => setIndex((current) => (current + 1) % wordCount),
			SAMPLE_WORD_SEC * 1000,
		);
		return () => clearInterval(id);
	}, [playing, wordCount]);

	return index;
}

/** A small video frame with one caption line, so styling reads as it will over footage. */
export function CaptionStage({
	style,
	sentence,
	playing,
	width,
	height,
	fontSizePx,
	lineMs = style.lineMs,
}: {
	style: CaptionStyle;
	sentence: string;
	playing: boolean;
	width: number;
	height: number;
	fontSizePx: number;
	lineMs?: number;
}) {
	const captions = sampleCaptions(sentence);
	const activeIndex = useCaptionCycle(captions.length, playing);
	const lines = groupIntoLines(captions, lineMs);
	const seconds = captions[activeIndex].startMs / 1000;
	const line = lines.find(
		({ firstWordIndex, tokens }) =>
			activeIndex < firstWordIndex + tokens.length,
	);
	return (
		<div
			className="relative shrink-0 overflow-hidden rounded-lg bg-on-media"
			style={{ width, height }}
		>
			<CaptionOverlay
				style={style}
				words={line ? wordsAt(line.tokens, seconds) : []}
				fontSizePx={fontSizePx}
			/>
		</div>
	);
}
