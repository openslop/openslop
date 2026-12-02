"use client";

import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageWithShimmer } from "./image-with-shimmer";
import { useMediaSettled } from "./use-media-settled";
import { VideoPoster } from "./video-poster";
import type { ResultKind } from "@/lib/canvas/types";
import { mediaUrlAt } from "@/lib/render/clip-trim";

interface MediaWithSkeletonProps {
	outputKind: ResultKind;
	src: string;
	alt: string;
	videoInteractive?: boolean;
	atSec?: number;
	objectFit?: "cover" | "contain";
}

export function MediaWithSkeleton({
	outputKind,
	src,
	alt,
	videoInteractive = false,
	atSec = 0,
	objectFit = "cover",
}: MediaWithSkeletonProps) {
	const [media, setMedia] = useState<
		HTMLImageElement | HTMLVideoElement | null
	>(null);
	const settled = useMediaSettled(media);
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
			{videoInteractive ? (
				<video
					ref={setMedia}
					src={mediaUrlAt(src, atSec)}
					aria-label={alt}
					controls
					className={`w-full h-full ${fitClass}`}
				/>
			) : (
				<VideoPoster
					ref={setMedia}
					src={src}
					atSec={atSec}
					alt={alt}
					className={`w-full h-full ${fitClass} pointer-events-none`}
				/>
			)}
			{!settled && <Skeleton className="absolute inset-0" />}
		</>
	);
}
