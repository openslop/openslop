"use client";

import { useState, type SyntheticEvent } from "react";
import Image, { type ImageProps } from "next/image";
import { Skeleton } from "@/components/ui/skeleton";

/** `next/image` with a shimmer overlay that hides once the image loads or fails. */
export function ImageWithShimmer({
	alt,
	onLoad,
	onError,
	...props
}: ImageProps) {
	const [settled, setSettled] = useState(false);
	return (
		<>
			<Image
				{...props}
				alt={alt}
				onLoad={(event: SyntheticEvent<HTMLImageElement>) => {
					onLoad?.(event);
					setSettled(true);
				}}
				onError={(event: SyntheticEvent<HTMLImageElement>) => {
					onError?.(event);
					setSettled(true);
				}}
			/>
			{!settled && <Skeleton className="absolute inset-0" />}
		</>
	);
}
