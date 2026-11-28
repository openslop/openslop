"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageWithShimmer } from "./image-with-shimmer";
import { useMediaSettled } from "./use-media-settled";
import type { ResultKind } from "@/lib/canvas/types";

interface MediaWithSkeletonProps {
	outputKind: ResultKind;
	src: string;
	alt: string;
	interactive?: boolean;
}

export function MediaWithSkeleton({
	outputKind,
	src,
	alt,
	interactive = false,
}: MediaWithSkeletonProps) {
	const [video, setVideo] = useState<HTMLVideoElement | null>(null);
	const videoSettled = useMediaSettled(video);
	const fitClass = interactive ? "object-contain" : "object-cover";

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
				controls={interactive}
				className={cn(
					"w-full h-full",
					fitClass,
					!interactive && "pointer-events-none",
				)}
			/>
			{!videoSettled && <Skeleton className="absolute inset-0" />}
		</>
	);
}
