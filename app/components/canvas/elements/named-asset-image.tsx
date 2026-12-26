"use client";

import type { ComponentProps } from "react";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { useImageAsset } from "../hooks/use-image-asset";
import { ASSET_KIND_ICONS } from "./asset-kinds";
import { PictureAvatar, type PictureAvatarSize } from "./picture-avatar";

const FALLBACK_ICON_PX = { sm: ICON_SIZES.header, xs: ICON_SIZES.sm };

/** A named asset's image, or its kind's icon until it has one. */
export function NamedAssetImage({
	name,
	size = "sm",
	shape,
	className,
}: {
	name?: string;
	size?: PictureAvatarSize;
	shape?: ComponentProps<typeof PictureAvatar>["shape"];
	className?: string;
}) {
	const { url, kind = "character" } = useImageAsset(name);
	const Icon = ASSET_KIND_ICONS[kind];
	return (
		<PictureAvatar
			src={url}
			alt={name}
			size={size}
			shape={shape}
			className={className}
			fallback={<Icon size={FALLBACK_ICON_PX[size]} />}
		/>
	);
}
