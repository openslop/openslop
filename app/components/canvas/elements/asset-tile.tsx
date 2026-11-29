"use client";

import type { ReactNode } from "react";
import type { IconComponent } from "@/components/ui/icon";
import {
	Thumbnail,
	ThumbnailCaption,
	ThumbnailFace,
} from "@/components/ui/thumbnail";
import {
	isGenerationActive,
	type GenerationStatus,
} from "@/lib/generation/snapshots";
import type { VisualKind } from "@/lib/canvas/types";
import { MediaWithSkeleton } from "@/lib/components/media-with-skeleton";
import { GenerationIndicator } from "./generation-indicator";
import { PlaceholderBallsLoader } from "./placeholder-balls";
import { CancelButton } from "./generation-overlays";
import {
	TileActions,
	TileCorner,
	TilePrimaryAction,
	useViewLarger,
	type TilePrimary,
} from "./tile-actions";

const VARIANTS = {
	tile: { fit: "cover", indicator: "sm", preview: false },
	preview: { fit: "contain", indicator: "md", preview: true },
} as const;

function TileFaceContent({
	name,
	Icon,
	src,
	kind,
	generating,
	fallback,
	variant,
}: {
	name: string;
	Icon: IconComponent;
	src: string | undefined;
	kind: VisualKind;
	generating: boolean;
	fallback: "initial" | "icon" | "orbs";
	variant: keyof typeof VARIANTS;
}) {
	const { fit, preview } = VARIANTS[variant];
	if (generating) return <PlaceholderBallsLoader generating />;
	if (src)
		return (
			<MediaWithSkeleton
				key={src}
				outputKind={kind}
				src={src}
				alt={preview ? name : ""}
				objectFit={fit}
				videoInteractive={preview}
			/>
		);
	if (fallback === "orbs") return <PlaceholderBallsLoader generating={false} />;
	return (
		<span className="flex items-center justify-center text-body-lg">
			{fallback === "icon" ? (
				<Icon className="h-5 w-5" />
			) : (
				name.trim().charAt(0).toUpperCase()
			)}
		</span>
	);
}

export function AssetTile({
	name,
	variant = "tile",
	previewUrl,
	previewKind = "image",
	context,
	createdAt,
	costUsd,
	Icon,
	status = "idle",
	startedAt = null,
	queuedReason = null,
	primary,
	viewLarger = true,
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
	/** What the picture is, as its larger view says. */
	context?: string;
	createdAt?: string;
	costUsd?: number;
	Icon: IconComponent;
	status?: GenerationStatus;
	startedAt?: number | null;
	queuedReason?: string | null;
	primary?: TilePrimary;
	viewLarger?: boolean;
	onRemove?: () => void;
	removeFrom?: string;
	onDelete?: () => void;
	onCancel?: () => void;
	badge?: ReactNode;
	/** Menu items after View larger. */
	menu?: ReactNode;
	/** Over the face, under its actions. */
	children?: ReactNode;
	fallback?: "initial" | "icon" | "orbs";
}) {
	const look = VARIANTS[variant];
	const viewer = useViewLarger(
		previewUrl && viewLarger
			? {
					src: previewUrl,
					kind: previewKind,
					name,
					context,
					createdAt,
					costUsd,
				}
			: undefined,
	);
	const viewOnFace = !primary && !look.preview;
	const face = viewOnFace ? viewer.primary : primary;
	const viewItem = !viewOnFace && viewer.item;
	const menuItems = (viewItem || menu) && (
		<>
			{viewItem}
			{menu}
		</>
	);
	return (
		<Thumbnail fill={look.preview} className="group/tile relative">
			<ThumbnailFace className="@container/tile">
				<TileFaceContent
					name={name}
					Icon={Icon}
					src={previewUrl}
					kind={previewKind}
					generating={status === "generating"}
					fallback={fallback}
					variant={variant}
				/>
				{children}
				{face && <TilePrimaryAction {...face} />}
				<TileCorner>
					{isGenerationActive(status) ? (
						<>
							<GenerationIndicator
								status={status}
								startedAt={startedAt}
								queuedReason={queuedReason}
								size={look.indicator}
							/>
							{onCancel && <CancelButton onClick={onCancel} />}
						</>
					) : (
						<TileActions
							name={name}
							onRemove={onRemove}
							removeFrom={removeFrom}
							onDelete={onDelete}
							menu={menuItems}
						/>
					)}
					{badge}
				</TileCorner>
			</ThumbnailFace>
			{viewer.dialog}
			{!look.preview && (
				<ThumbnailCaption title={name} icon={<Icon size={10} />}>
					{name}
				</ThumbnailCaption>
			)}
		</Thumbnail>
	);
}
