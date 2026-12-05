"use client";

import { use, useMemo } from "react";
import { loadPeaks, PEAK_COUNT } from "@/lib/components/peaks";
import { soundwaveMaskStyle, toBarHeights } from "@/lib/components/soundwave";
import { clamp } from "@/lib/utils";

const SAMPLE_SPACING_PX = 2;
/** Sample counts snap to this so a resize doesn't rebuild the mask per pixel. */
const SAMPLE_QUANTUM = 16;
// Past the count `loadPeaks` extracts, more samples only repeat themselves.
const SAMPLE_RANGE = { min: 8, max: PEAK_COUNT };

/** Mask-painted so it takes the text colour; the clip's frame crops it to the trim. Suspends until the audio is decoded. */
export function ClipWaveform({
	src,
	width,
	offset,
}: {
	src: string;
	width: number;
	offset: number;
}) {
	const peaks = use(loadPeaks(src));
	const sampleCount = clamp(
		Math.round(width / SAMPLE_SPACING_PX / SAMPLE_QUANTUM) * SAMPLE_QUANTUM,
		SAMPLE_RANGE.min,
		SAMPLE_RANGE.max,
	);

	const style = useMemo(
		() => soundwaveMaskStyle(toBarHeights(peaks, sampleCount)),
		[peaks, sampleCount],
	);

	return (
		<div className="h-full" style={{ width, translate: `${-offset}px` }}>
			<div className="h-full bg-current" style={style} />
		</div>
	);
}
