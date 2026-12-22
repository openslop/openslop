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
import { GenerationIndicator } from "./generation-indicator";
import { DitherLoader } from "./dither-loader";
import { CancelButton } from "./generation-overlays";
import {
	TileActions,
	TileCorner,
	TilePrimaryAction,
	type TilePrimary,
} from "./tile-actions";
import { UploadedTileBadge } from "./uploaded-badge";

const VARIANTS = {
	tile: { objectFit: "cover", indicatorSize: "sm", videoControls: "none" },
	output: { objectFit: "contain", indicatorSize: "md", videoControls: "play" },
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
	menu,
	onRemove,
	removeFrom,
	onDelete,
	onCancel,
	badge,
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
	/** What choosing the face does. */
	primary?: TilePrimary;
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
	const { objectFit, indicatorSize, videoControls } = VARIANTS[variant];
	const isOutput = variant === "output";
	const generating = job?.state === "generating";
	return (
		<Thumbnail fullWidth={isOutput} className="group/tile relative">
			<ThumbnailFace className="@container/tile">
				<TileFaceMedia
					name={name}
					Icon={Icon}
					src={previewUrl}
					kind={previewKind}
					alt={isOutput ? name : ""}
					objectFit={objectFit}
					videoControls={videoControls}
					generating={generating}
					fallback={fallback}
				/>
				{children}
				{primary && <TilePrimaryAction {...primary} />}
				<TileCorner>
					{job ? (
						<>
							<GenerationIndicator
								job={job}
								queuedReason={queuedReason}
								size={indicatorSize}
							/>
							{onCancel && <CancelButton onClick={onCancel} />}
						</>
					) : (
						<TileActions
							name={name}
							onRemove={onRemove}
							removeFrom={removeFrom}
							onDelete={onDelete}
							menu={menu}
						/>
					)}
				</TileCorner>
				<TileCorner position="bottom-right">
					{badge}
					{previewUrl && !isOutput && !generating && (
						<UploadedTileBadge url={previewUrl} />
					)}
				</TileCorner>
			</ThumbnailFace>
			{!isOutput && (
				<ThumbnailCaption title={name} icon={<Icon size={10} />}>
					{name}
				</ThumbnailCaption>
			)}
		</Thumbnail>
	);
}

export type AssetTileProps = ComponentProps<typeof AssetTile>;
