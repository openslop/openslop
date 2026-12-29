"use client";

import type { KeyboardEvent, MouseEvent } from "react";
import dynamic from "next/dynamic";
import { catchError } from "next/error";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTime } from "@/lib/render/timestamps";
import { clamp, cn } from "@/lib/utils";
import { seekKeyStep, sliderKeyTarget } from "./slider-keys";

// Audio decodes in the browser only.
const WaveformBars = dynamic(
	() => import("./waveform-bars").then((module) => module.WaveformBars),
	{ ssr: false, loading: () => <Skeleton className="absolute inset-0" /> },
);

const NoBarsOnFailedDecode = catchError(() => null);

/** An audio track drawn as its waveform, and the slider that seeks it. Times in seconds. */
export function Waveform({
	src,
	currentTime,
	duration,
	onSeek,
	className,
}: {
	src: string;
	currentTime: number;
	/** 0 until the audio has loaded, which leaves nothing to seek. */
	duration: number;
	onSeek: (time: number) => void;
	className?: string;
}) {
	const seekable = duration > 0;
	const progress = seekable ? currentTime / duration : 0;

	const handleClick = (event: MouseEvent<HTMLDivElement>) => {
		const rect = event.currentTarget.getBoundingClientRect();
		onSeek(clamp((event.clientX - rect.left) / rect.width, 0, 1) * duration);
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		const target = sliderKeyTarget(event.key, progress, seekKeyStep(duration));
		if (target === null) return;
		event.preventDefault();
		onSeek(target * duration);
	};

	return (
		<div
			role="slider"
			tabIndex={seekable ? 0 : -1}
			aria-label="Seek"
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(progress * 100)}
			aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
			aria-disabled={!seekable || undefined}
			className={cn("relative cursor-pointer rounded-md focus-ring", className)}
			onClick={seekable ? handleClick : undefined}
			onKeyDown={seekable ? handleKeyDown : undefined}
		>
			<NoBarsOnFailedDecode key={src}>
				<WaveformBars src={src} progress={progress} />
			</NoBarsOnFailedDecode>
		</div>
	);
}
