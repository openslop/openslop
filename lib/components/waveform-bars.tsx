"use client";

import { use, useMemo } from "react";
import { loadPeaks } from "./peaks";
import {
	AUDIO_SAMPLE_COUNT,
	soundwaveMaskStyle,
	toBarHeights,
} from "./soundwave";

/** The bars of `src`, filled up to `progress`. Suspends until the audio is decoded. */
export function WaveformBars({
	src,
	progress,
}: {
	src: string;
	progress: number;
}) {
	const peaks = use(loadPeaks(src));
	const maskStyle = useMemo(
		() => soundwaveMaskStyle(toBarHeights(peaks, AUDIO_SAMPLE_COUNT)),
		[peaks],
	);
	return (
		<>
			<div className="absolute inset-0 bg-muted-foreground" style={maskStyle} />
			<div
				className="absolute inset-0 bg-foreground"
				style={{
					...maskStyle,
					clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`,
				}}
			/>
		</>
	);
}
