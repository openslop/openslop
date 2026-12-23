"use client";

import { useState, type SyntheticEvent } from "react";
import Image, { type ImageProps } from "next/image";
import { Skeleton } from "@/components/ui/skeleton";

/** `next/image` with a shimmer overlay that hides once the image loads or fails. */
export function ImageWithShimmer({
	src,
	alt,
	onLoad,
	onError,
	...props
}: ImageProps) {
	const [settledSrc, setSettledSrc] = useState<ImageProps["src"]>();
	return (
		<>
			<Image
				{...props}
				src={src}
				alt={alt}
				onLoad={(event: SyntheticEvent<HTMLImageElement>) => {
					onLoad?.(event);
					setSettledSrc(src);
				}}
				onError={(event: SyntheticEvent<HTMLImageElement>) => {
					onError?.(event);
					setSettledSrc(src);
				}}
			/>
			{settledSrc !== src && <Skeleton className="absolute inset-0" />}
		</>
	);
}
