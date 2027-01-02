"use client";

import type { ComponentProps, ReactNode } from "react";
import dynamic from "next/dynamic";
import { catchError } from "next/error";
import { Skeleton } from "@/components/ui/skeleton";

// Audio decodes in the browser only.
const DecodedBars = dynamic(
	() => import("./decoded-bars").then((module) => module.DecodedBars),
	{ ssr: false, loading: () => <Skeleton className="absolute inset-0" /> },
);

const DecodeBoundary = catchError(
	({ fallback }: { fallback: ReactNode }) => fallback,
);

/** A box whose background and children show only through the audio's waveform. */
export function WaveformBars({
	src,
	fallback,
	...bars
}: ComponentProps<typeof DecodedBars> & {
	/** Shown when the audio fails to decode. */
	fallback?: ReactNode;
}) {
	return (
		<DecodeBoundary key={src} fallback={fallback}>
			<DecodedBars src={src} {...bars} />
		</DecodeBoundary>
	);
}
