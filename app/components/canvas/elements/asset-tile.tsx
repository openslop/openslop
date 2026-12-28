"use client";

import type { ComponentProps, ReactNode } from "react";
import type { IconComponent } from "@/components/ui/icon";
import {
	Thumbnail,
	ThumbnailCaption,
	ThumbnailFace,
} from "@/components/ui/thumbnail";
import type { GenerationJob } from "@/lib/generation/element-generation";
import type { VisualKind } from "@/lib/canvas/types";
import { MediaWithSkeleton } from "@/lib/components/media-with-skeleton";
import { GenerationStatus } from "./generation-status";
import { DitherLoader } from "./dither-loader";
import {
	TileActions,
	TileCorner,
	TilePrimaryAction,
	type TileAction,
	type TilePrimary,
} from "./tile-actions";
import { UploadedTileBadge } from "./uploaded-badge";

const VARIANTS = {
	tile: {
		objectFit: "cover",
		indicatorSize: "sm",
		videoControls: "none",
		fullWidth: false,
		captioned: true,
	},
	output: {
		objectFit: "contain",
		indicatorSize: "md",
		videoControls: "play",
		fullWidth: true,
		captioned: false,
	},
} as const;

const initialOf = (name: string) => name.trim().charAt(0).toUpperCase();

function TileFaceMedia({
	name,
	Icon,
	src,
	kind,
	alt,
	objectFit,
	videoControls,
	generating,
	fallback,
}: {
	name: string;
	Icon: IconComponent;
	src: string | undefined;
	kind: VisualKind;
	alt: string;
	objectFit: "cover" | "contain";
	videoControls: "none" | "play";
	generating: boolean;
	fallback: "initial" | "icon" | "dither";
}) {
	if (generating) return <DitherLoader type={kind} generating />;
	if (src)
		return (
			<MediaWithSkeleton
				key={src}
				outputKind={kind}
				src={src}
				alt={alt}
				objectFit={objectFit}
				videoControls={videoControls}
			/>
		);
	if (fallback === "dither")
		return <DitherLoader type={kind} generating={false} />;
	return (
		<span className="flex items-center justify-center text-body-lg">
			{fallback === "icon" ? <Icon className="h-5 w-5" /> : initialOf(name)}
		</span>
	);
}

export function AssetTile({
	name,
	variant = "tile",
	previewUrl,
	previewKind = "image",
	Icon,
	job,
	queuedReason = null,
	primary,
	actions = [],
	menu,
	onRemove,
	removeFrom,
	onDelete,
	onCancel,
	badge = previewUrl && <UploadedTileBadge url={previewUrl} />,
	children,
	fallback = "initial",
}: {
	name: string;
	variant?: keyof typeof VARIANTS;
	previewUrl?: string;
	previewKind?: VisualKind;
	Icon: IconComponent;
	job?: GenerationJob | null;
	queuedReason?: string | null;
	/** What choosing the face does, when the caller decides it. */
	primary?: TilePrimary;
	/** In menu order: the last takes the face when `primary` leaves it free, the rest open the ⋮. */
	actions?: TileAction[];
	onRemove?: () => void;
	removeFrom?: string;
	onDelete?: () => void;
	onCancel?: () => void;
	badge?: ReactNode;
	/** The ⋮'s items, before Remove and Delete. */
	menu?: ReactNode;
	/** Over the face, under its actions. */
	children?: ReactNode;
	fallback?: "initial" | "icon" | "dither";
}) {
	const { objectFit, indicatorSize, videoControls, fullWidth, captioned } =
		VARIANTS[variant];
	const face = primary ?? actions.at(-1);
	return (
		<Thumbnail fullWidth={fullWidth} className="group/tile relative">
			<ThumbnailFace className="@container/tile">
				<TileFaceMedia
					name={name}
					Icon={Icon}
					src={previewUrl}
					kind={previewKind}
					alt={captioned ? "" : name}
					objectFit={objectFit}
					videoControls={videoControls}
					generating={job?.state === "generating"}
					fallback={fallback}
				/>
				{children}
				{face && <TilePrimaryAction {...face} />}
				<TileCorner>
					{job ? (
						<GenerationStatus
							job={job}
							queuedReason={queuedReason}
							size={indicatorSize}
							onCancel={onCancel}
						/>
					) : (
						<TileActions
							name={name}
							onRemove={onRemove}
							removeFrom={removeFrom}
							onDelete={onDelete}
							menuActions={actions.filter((action) => action !== face)}
							menu={menu}
						/>
					)}
				</TileCorner>
				<TileCorner position="bottom-right">{badge}</TileCorner>
			</ThumbnailFace>
			{captioned && (
				<ThumbnailCaption title={name} icon={<Icon size={10} />}>
					{name}
				</ThumbnailCaption>
			)}
		</Thumbnail>
	);
}

export type AssetTileProps = ComponentProps<typeof AssetTile>;
