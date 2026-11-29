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
	tile: { objectFit: "cover", indicatorSize: "sm" },
	output: { objectFit: "contain", indicatorSize: "md" },
} as const;

const initialOf = (name: string) => name.trim().charAt(0).toUpperCase();

function TileFaceMedia({
	name,
	Icon,
	src,
	kind,
	alt,
	objectFit,
	interactive,
	generating,
	fallback,
}: {
	name: string;
	Icon: IconComponent;
	src: string | undefined;
	kind: VisualKind;
	alt: string;
	objectFit: "cover" | "contain";
	interactive: boolean;
	generating: boolean;
	fallback: "initial" | "icon" | "orbs";
}) {
	if (generating) return <PlaceholderBallsLoader generating />;
	if (src)
		return (
			<MediaWithSkeleton
				key={src}
				outputKind={kind}
				src={src}
				alt={alt}
				objectFit={objectFit}
				videoInteractive={interactive}
			/>
		);
	if (fallback === "orbs") return <PlaceholderBallsLoader generating={false} />;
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
	context,
	createdAt,
	costUsd,
	Icon,
	status = "idle",
	startedAt = null,
	queuedReason = null,
	primary,
	viewLarger = "menu",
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
	/** Where View larger goes: on the face, in the ⋮, or nowhere. */
	viewLarger?: "face" | "menu" | "none";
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
	const { objectFit, indicatorSize } = VARIANTS[variant];
	const isOutput = variant === "output";
	const largeView = useViewLarger(
		previewUrl && viewLarger !== "none"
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
	const faceAction = viewLarger === "face" ? largeView.primary : primary;
	const viewLargerMenuItem = viewLarger === "menu" && largeView.menuItem;
	const menuItems = (viewLargerMenuItem || menu) && (
		<>
			{viewLargerMenuItem}
			{menu}
		</>
	);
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
					interactive={isOutput}
					generating={status === "generating"}
					fallback={fallback}
				/>
				{children}
				{faceAction && <TilePrimaryAction {...faceAction} />}
				<TileCorner>
					{isGenerationActive(status) ? (
						<>
							<GenerationIndicator
								status={status}
								startedAt={startedAt}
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
							menu={menuItems}
						/>
					)}
					{badge}
				</TileCorner>
			</ThumbnailFace>
			{largeView.dialog}
			{!isOutput && (
				<ThumbnailCaption title={name} icon={<Icon size={10} />}>
					{name}
				</ThumbnailCaption>
			)}
		</Thumbnail>
	);
}
