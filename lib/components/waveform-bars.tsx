"use client";

import { Suspense, use, useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { loadPeaks } from "./peaks";
import {
	AUDIO_SAMPLE_COUNT,
	soundwaveMaskStyle,
	toBarHeights,
} from "./soundwave";

export function WaveformBars({
	src,
	progress,
}: {
	src: string;
	progress: number;
}) {
	// In state because React retries a failed render, and asking again there would refetch forever.
	const [loading] = useState(() => loadPeaks(src));
	return (
		<Suspense fallback={<Skeleton className="absolute inset-0" />}>
			<Bars loading={loading} progress={progress} />
		</Suspense>
	);
}

function Bars({
	loading,
	progress,
}: {
	loading: Promise<number[]>;
	progress: number;
}) {
	const peaks = use(loading);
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
