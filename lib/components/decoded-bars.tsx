"use client";

import {
	Suspense,
	use,
	useMemo,
	useState,
	type ComponentProps,
	type CSSProperties,
} from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { loadPeaks, PEAK_COUNT } from "./peaks";

type BarsProps = { sampleCount: number } & Pick<
	ComponentProps<"div">,
	"className" | "style" | "children"
>;

export function DecodedBars({ src, ...bars }: { src: string } & BarsProps) {
	// In state because React retries a failed render, and asking again there would refetch forever.
	const [loading] = useState(() => loadPeaks(src));
	return (
		<Suspense fallback={<Skeleton className="absolute inset-0" />}>
			<Bars loading={loading} {...bars} />
		</Suspense>
	);
}

function Bars({
	loading,
	sampleCount,
	style,
	...props
}: { loading: Promise<number[]> } & BarsProps) {
	const peaks = use(loading);
	// Past the count `loadPeaks` extracts, more samples only repeat themselves.
	const count = Math.min(sampleCount, PEAK_COUNT);
	const maskStyle = useMemo(
		() => soundwaveMaskStyle(toBarHeights(peaks, count)),
		[peaks, count],
	);
	return <div {...props} style={{ ...style, ...maskStyle }} />;
}

const SOUNDWAVE_MASK_STYLE: CSSProperties = {
	maskSize: "100% 100%",
	WebkitMaskSize: "100% 100%",
	maskRepeat: "no-repeat",
	WebkitMaskRepeat: "no-repeat",
};

/** The whole style a soundwave needs: the mask for `heights`, stretched to fit. */
function soundwaveMaskStyle(heights: number[]): CSSProperties {
	const mask = buildSoundwaveMask(heights);
	return { ...SOUNDWAVE_MASK_STYLE, maskImage: mask, WebkitMaskImage: mask };
}

/** Silence still draws a hairline, so an empty stretch reads as audio, not a gap. */
const MIN_HEIGHT = 4;

/** A single loud bucket otherwise draws as a spike the ear never hears. */
function smooth(values: number[]): number[] {
	return values.map((value, i) => {
		const before = values[i - 1] ?? value;
		const after = values[i + 1] ?? value;
		return (before + value + after) / 3;
	});
}

/** Peaks (0–1) to `count` smoothed heights (0–100); no peaks draws as silence. */
export function toBarHeights(peaks: number[], count: number): number[] {
	const sampled = Array.from(
		{ length: count },
		(_, i) => (peaks[Math.floor((i * peaks.length) / count)] ?? 0) * 100,
	);
	return smooth(sampled).map((height) => Math.max(MIN_HEIGHT, height));
}

/** Heights mirrored into one mask, so the waveform paints with a theme background colour. */
export function buildSoundwaveMask(heights: number[]) {
	// A lone height has no span to draw across, so it becomes a flat band.
	const samples = heights.length === 1 ? [heights[0], heights[0]] : heights;
	const step = 100 / (samples.length - 1);
	const at = (i: number) => (i * step).toFixed(2);
	const top = samples.map((h, i) => `${at(i)},${((100 - h) / 2).toFixed(2)}`);
	const bottom = samples
		.map((h, i) => `${at(i)},${((100 + h) / 2).toFixed(2)}`)
		.reverse();
	const points = [...top, ...bottom].join(" ");
	return `url("data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="${points}" fill="white"/></svg>`,
	)}")`;
}
