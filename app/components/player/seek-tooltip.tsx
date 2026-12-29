"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { clamp } from "@/lib/utils";
import { toFrames } from "@/lib/render/frames";
import { findSegmentAtFrame } from "@/lib/render/scene-segments";
import { formatTime } from "@/lib/render/timestamps";
import { useLayout } from "./render-layout-context";
import type { ScrubHover } from "./scrub-bar";

const TOOLTIP_WIDTH = 160;
const HOVER_SETTLE_MS = 80;

export function SeekTooltip({ hover }: { hover: ScrubHover }) {
	const { layout, segments } = useLayout();
	// Loads a picture only where the pointer holds still, not for every scene it crosses.
	const [settled, setSettled] = useState<ScrubHover>();
	useEffect(() => {
		const timer = setTimeout(() => setSettled(hover), HOVER_SETTLE_MS);
		return () => clearTimeout(timer);
	}, [hover]);

	const secondsAt = ({ ratio }: ScrubHover) => ratio * layout.totalDurationSec;
	const segmentAt = (at: ScrubHover) =>
		findSegmentAtFrame(
			segments,
			toFrames(secondsAt(at), layout.fps),
			layout.fps,
		);

	const segment = segmentAt(hover);
	if (!segment) return null;
	const thumbnail = settled && segmentAt(settled)?.thumbnail;

	const half = TOOLTIP_WIDTH / 2;
	const left = clamp(hover.x, half, Math.max(half, hover.width - half));

	return (
		<div
			className="pointer-events-none absolute bottom-full z-50 mb-2 -translate-x-1/2"
			style={{ left, width: TOOLTIP_WIDTH }}
		>
			<div className="relative aspect-video w-full overflow-hidden rounded-sm bg-on-media/80 ring-1 ring-border">
				{thumbnail ? (
					thumbnail.kind === "image" ? (
						<Image
							src={thumbnail.url}
							alt=""
							fill
							sizes={`${TOOLTIP_WIDTH}px`}
							className="object-contain"
						/>
					) : (
						<video
							src={thumbnail.url}
							preload="metadata"
							muted
							playsInline
							className="h-full w-full object-contain"
						/>
					)
				) : null}
			</div>
			<div className="mt-1 flex items-center justify-between gap-2 rounded-md bg-on-media/80 px-2 py-1 text-label text-on-media-foreground shadow-elevation-1">
				<span className="font-numeric">{formatTime(secondsAt(hover))}</span>
				<span className="truncate text-on-media-foreground/70">
					{segment.label}
				</span>
			</div>
		</div>
	);
}
