"use client";

import type { ComponentProps } from "react";
import { getImageProps } from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const IMAGE_PX = { sm: 24, xs: 18 };

export type PictureAvatarSize = keyof typeof IMAGE_PX;

/** A picture as an avatar, showing `fallback` until it loads. */
export function PictureAvatar({
	src,
	alt = "",
	size = "sm",
	shape,
	className,
	fallback,
}: {
	src?: string;
	alt?: string;
	size?: PictureAvatarSize;
	shape?: ComponentProps<typeof Avatar>["shape"];
	className?: string;
	fallback?: React.ReactNode;
}) {
	return (
		// Radix keeps its "loaded" status after the image unmounts, so a new url remounts it.
		<Avatar key={src} size={size} shape={shape} className={className}>
			{/* Radix preloads whatever `src` it gets, so hand it the optimizer's size, not the original. */}
			{src && (
				<AvatarImage
					{...getImageProps({
						src,
						alt,
						width: IMAGE_PX[size],
						height: IMAGE_PX[size],
					}).props}
					className="object-cover object-center"
				/>
			)}
			<AvatarFallback className="bg-transparent text-current">
				{fallback}
			</AvatarFallback>
		</Avatar>
	);
}
