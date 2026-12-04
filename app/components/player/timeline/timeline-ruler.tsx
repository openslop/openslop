"use client";

import { useMemo, type CSSProperties } from "react";
import { usePointerDrag } from "@/lib/components/use-pointer-drag";
import { formatTime } from "@/lib/render/timestamps";
import { cn } from "@/lib/utils";
import { RULER_HEIGHT, RULER_LABEL } from "../dock-layout";
import { buildTicks, subdivision, tickInterval } from "./timeline-ticks";

const dots = (spacing: number): CSSProperties => ({
	backgroundImage:
		"radial-gradient(circle, currentColor 0.75px, transparent 1.25px)",
	backgroundSize: `${spacing}px 100%`,
	backgroundPosition: "0 center",
});

/**
 * Timecode ruler doubling as a scrub surface. Pointer-only by design: the
 * transport bar's seek slider above is the keyboard-accessible equivalent.
 */
export function TimelineRuler({
	totalDurationSec,
	pxPerSec,
	onScrub,
	onScrubStart,
	onScrubEnd,
}: {
	totalDurationSec: number;
	pxPerSec: number;
	onScrub: (seconds: number) => void;
	onScrubStart: () => void;
	onScrubEnd: () => void;
}) {
	const { ticks, spacing } = useMemo(() => {
		const interval = tickInterval(pxPerSec);
		return {
			ticks: buildTicks(totalDurationSec, interval),
			spacing: subdivision(interval * pxPerSec),
		};
	}, [totalDurationSec, pxPerSec]);

	const drag = usePointerDrag({
		onStart: onScrubStart,
		onMove: (event) => {
			const rect = event.currentTarget.getBoundingClientRect();
			onScrub((event.clientX - rect.left) / pxPerSec);
		},
		onEnd: onScrubEnd,
	});

	return (
		<div
			role="presentation"
			className={`relative shrink-0 cursor-pointer touch-none select-none text-border ${RULER_HEIGHT}`}
			style={dots(spacing)}
			{...drag}
		>
			{ticks.map((seconds, index) => (
				<span
					key={seconds}
					aria-hidden="true"
					className={cn("absolute top-1/2 px-2", RULER_LABEL)}
					style={{
						left: seconds * pxPerSec,
						transform:
							index === 0 ? "translateY(-50%)" : "translate(-50%, -50%)",
					}}
				>
					{formatTime(seconds)}
				</span>
			))}
		</div>
	);
}
