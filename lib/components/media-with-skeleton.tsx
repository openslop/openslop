"use client";

import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageWithShimmer } from "./image-with-shimmer";
import { useMediaSettled } from "./use-media-settled";
import { VideoControls } from "./video-controls";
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
