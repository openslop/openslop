"use client";

import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageWithShimmer } from "./image-with-shimmer";
import { useMediaSettled } from "./use-media-settled";
import { Pause, Play } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import { startPlayback, stopFailedPlayback } from "./start-playback";
import { useMediaValue } from "./use-media-value";

import type { ResultKind } from "@/lib/canvas/types";

interface MediaWithSkeletonProps {
	outputKind: ResultKind;
	src: string;
	alt: string;
	/** `native` is the browser's own bar; `play` one play button, over the video once it loads. */
	videoControls?: "none" | "native" | "play";
	objectFit?: "cover" | "contain";
}

export function MediaWithSkeleton({
	outputKind,
	src,
	alt,
	videoControls = "none",
	objectFit = "cover",
}: MediaWithSkeletonProps) {
	const [video, setVideo] = useState<HTMLVideoElement | null>(null);
	const videoSettled = useMediaSettled(video);
	const fitClass = objectFit === "contain" ? "object-contain" : "object-cover";

	if (outputKind === "image") {
		return (
			<ImageWithShimmer
				src={src}
				alt={alt}
				fill
				className={fitClass}
				unoptimized
			/>
		);
	}
	return (
		<>
			<video
				ref={setVideo}
				src={src}
				aria-label={alt}
				playsInline
				onError={(event) => stopFailedPlayback(event.currentTarget)}
				controls={videoControls === "native"}
				className={`w-full h-full ${fitClass} ${videoControls === "native" ? "" : "pointer-events-none"}`}
			/>
			{!videoSettled && <Skeleton className="absolute inset-0" />}
			{videoControls === "play" && video && videoSettled && !video.error && (
				<VideoControls video={video} />
			)}
		</>
	);
}

const PLAYBACK_EVENTS = ["play", "pause"] as const;

function VideoControls({ video }: { video: HTMLVideoElement }) {
	const playing = useMediaValue(
		video,
		PLAYBACK_EVENTS,
		(media) => !media.paused,
		false,
	);
	return (
		<div className="pointer-events-none absolute inset-0 flex items-center justify-center">
			<TooltipIconButton
				label={playing ? "Pause" : "Play"}
				variant="onMedia"
				shape="round"
				onClick={() => (playing ? video.pause() : startPlayback(video))}
				className="pointer-events-auto"
			>
				{playing ? <Pause /> : <Play />}
			</TooltipIconButton>
		</div>
	);
}
