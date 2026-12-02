"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { videoPoster } from "@/lib/connectors/video/capture-frames";
import { mediaUrlAt } from "@/lib/render/clip-trim";

type Poster =
	| { key: string; status: "ready"; url: string }
	| { key: string; status: "failed" };

function usePoster(src: string, atSec: number): Poster | null {
	const key = `${atSec}@${src}`;
	const [poster, setPoster] = useState<Poster | null>(null);
	useEffect(() => {
		let live = true;
		let url: string | undefined;
		videoPoster(src, atSec).then(
			(jpeg) => {
				if (!live) return;
				url = URL.createObjectURL(jpeg);
				setPoster({ key, status: "ready", url });
			},
			() => {
				if (live) setPoster({ key, status: "failed" });
			},
		);
		return () => {
			live = false;
			if (url) URL.revokeObjectURL(url);
		};
	}, [key, src, atSec]);
	return poster?.key === key ? poster : null;
}

/** A still of the video at `atSec` for a thumbnail that never plays; a `<video>` only when the still cannot be decoded. */
export function VideoPoster({
	src,
	atSec = 0,
	alt,
	className,
	ref,
}: {
	src: string;
	atSec?: number;
	alt: string;
	className?: string;
	ref?: (media: HTMLImageElement | HTMLVideoElement | null) => void;
}) {
	const poster = usePoster(src, atSec);
	if (!poster) return null;
	if (poster.status === "failed")
		return (
			<video
				ref={ref}
				src={mediaUrlAt(src, atSec)}
				aria-label={alt}
				preload="metadata"
				muted
				playsInline
				className={className}
			/>
		);
	return (
		<Image
			ref={ref}
			src={poster.url}
			alt={alt}
			fill
			unoptimized
			draggable={false}
			className={className}
		/>
	);
}
