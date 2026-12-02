"use client";

import { useState, type ReactNode } from "react";
import { useSlateStatic } from "slate-react";
import { Image, Mic, Palette, Pencil, Play, Stop } from "@/components/ui/icon";
import { toastError } from "@/lib/toast-error";
import type { VisualKind } from "@/lib/canvas/types";
import type { MediaItem } from "@/lib/project/media";
import { useImageAsset } from "../hooks/use-image-asset";
import { ASSET_KIND_ICONS } from "./asset-kinds";
import { AssetTile, type AssetTileProps } from "./asset-tile";
import { AudioCard } from "./audio-card";
import { AudioPlayer } from "./audio-player";
import { MEDIA_KINDS } from "./media-kinds";
import { useViewLarger, type TilePrimary } from "./tile-actions";
import { useAssetEditors } from "./asset-edit-context";
import { deleteArtStyle, deleteNamedAsset } from "./delete-asset";
import { LoadRequestItem, useLoadRequest } from "../media/load-request";

type TileProps = { children?: ReactNode };

/** A face that opens the editor, which has View larger itself. */
const opensEditor = (name: string, onSelect: () => void): TilePrimary => ({
	label: `Edit ${name}`,
	icon: Pencil,
	onSelect,
});

/** A picture whose face shows it larger. */
export function ViewableTile({
	context,
	...tile
}: AssetTileProps & { previewUrl: string; context: string }) {
	const largeView = useViewLarger({
		src: tile.previewUrl,
		kind: tile.previewKind ?? "image",
		name: tile.name,
		context,
	});
	return (
		<>
			<AssetTile {...tile} primary={largeView.primary} />
			{largeView.dialog}
		</>
	);
}

export function ArtStyleAssetTile(tile: TileProps) {
	const editor = useSlateStatic();
	const { editAsset } = useAssetEditors();
	return (
		<AssetTile
			name="Art style"
			Icon={Palette}
			fallback="icon"
			primary={opensEditor("Art style", () => editAsset("asset_style"))}
			onDelete={() => deleteArtStyle(editor)}
			{...tile}
		/>
	);
}

type NamedTileProps = TileProps & { name: string };

/** A named asset by its image, or a character by their voice when they have no avatar. */
export function NamedAssetTile({ name, ...tile }: NamedTileProps) {
	const editor = useSlateStatic();
	const onDelete = () => deleteNamedAsset(editor, name);
	const { editAsset } = useAssetEditors();
	const { type, kind, url, status, startedAt, queuedReason } =
		useImageAsset(name);
	return type && kind ? (
		<AssetTile
			name={name}
			previewUrl={url}
			Icon={ASSET_KIND_ICONS[kind]}
			status={status}
			startedAt={startedAt}
			queuedReason={queuedReason}
			primary={opensEditor(name, () => editAsset(type, name))}
			onDelete={onDelete}
			{...tile}
		/>
	) : (
		<AssetTile
			name={name}
			Icon={Mic}
			fallback="icon"
			primary={opensEditor(name, () => editAsset("asset_voice", name))}
			onDelete={onDelete}
			{...tile}
		/>
	);
}

type ReferenceTileProps = { url: string; index: number; onRemove: () => void };

/** A reference image whose face shows it larger and whose corner button takes it off the references. */
export function ReferenceTile({ url, index, onRemove }: ReferenceTileProps) {
	return (
		<ViewableTile
			name={`Reference ${index + 1}`}
			previewUrl={url}
			Icon={Image}
			onRemove={onRemove}
			removeFrom="references"
			context="Reference image"
		/>
	);
}

type MediaTileProps = TileProps &
	Pick<AssetTileProps, "onRemove" | "removeFrom"> & {
		item: MediaItem;
		menu?: ReactNode;
		onDelete?: () => void;
	};

type MediaAssetTileProps = MediaTileProps & { primary?: TilePrimary };

/** A picture or video whose face shows it larger unless the caller gives the face a job, which moves View larger to the ⋮. */
function VisualMediaTile({
	item: { name, kind, url, createdAt, costUsd },
	primary,
	menu,
	onDelete,
	onRemove,
	removeFrom,
	children,
}: MediaAssetTileProps & { item: { kind: VisualKind } }) {
	const largeView = useViewLarger({
		src: url,
		kind,
		name,
		context: "Media",
		createdAt,
		costUsd,
	});
	return (
		<>
			<AssetTile
				name={name}
				previewUrl={url}
				previewKind={kind}
				Icon={MEDIA_KINDS[kind].Icon}
				fallback="icon"
				primary={primary ?? largeView.primary}
				menu={
					primary ? (
						<>
							{largeView.menuItem}
							{menu}
						</>
					) : (
						menu
					)
				}
				onDelete={onDelete}
				onRemove={onRemove}
				removeFrom={removeFrom}
			>
				{children}
			</AssetTile>
			{largeView.dialog}
		</>
	);
}

/** A piece of the project's media as a small tile; audio has no picture, so only its icon. Its request takes the face unless the caller gave the face a job, which moves the request to the ⋮. */
export function MediaAssetTile({
	item,
	primary,
	menu,
	children,
	...actions
}: MediaAssetTileProps) {
	const request = useLoadRequest(item);
	const face = primary ?? request;
	const tileMenu =
		primary && request ? (
			<>
				<LoadRequestItem {...request} />
				{menu}
			</>
		) : (
			menu
		);
	const { kind } = item;
	return kind === "audio" ? (
		<AssetTile
			name={item.name}
			Icon={MEDIA_KINDS.audio.Icon}
			fallback="icon"
			primary={face}
			menu={tileMenu}
			{...actions}
		>
			{children}
		</AssetTile>
	) : (
		<VisualMediaTile
			item={{ ...item, kind }}
			primary={face}
			menu={tileMenu}
			{...actions}
		>
			{children}
		</VisualMediaTile>
	);
}

/** Media as a library shows it: a video's face plays it in place. */
export function LibraryMediaTile({
	item,
	children,
	...actions
}: MediaTileProps) {
	const [playing, setPlaying] = useState(false);
	const play: TilePrimary | undefined =
		item.kind === "video"
			? {
					label: `${playing ? "Stop" : "Play"} ${item.name}`,
					icon: playing ? Stop : Play,
					onSelect: () => setPlaying(!playing),
				}
			: undefined;
	return (
		<MediaAssetTile item={item} primary={play} {...actions}>
			{playing && (
				<video
					src={item.url}
					autoPlay
					onEnded={() => setPlaying(false)}
					onError={(event) => {
						setPlaying(false);
						toastError(
							event.currentTarget.error?.message || "the file could not load",
							"Could not play video",
						);
					}}
					className="pointer-events-none absolute inset-0 size-full object-cover"
				/>
			)}
			{children}
		</MediaAssetTile>
	);
}

/** Audio has no face to choose, so its request is always in the menu, and with it Delete. */
function MediaAudioRow({ item, menu, onDelete }: MediaTileProps) {
	const request = useLoadRequest(item);
	return (
		<AudioCard
			name={item.name}
			menu={
				<>
					{request && <LoadRequestItem {...request} />}
					{menu}
				</>
			}
			onDelete={onDelete}
		>
			<AudioPlayer src={item.url} tone="panel" />
		</AudioCard>
	);
}

/** A piece of media as a library lists it: pictures and video as tiles, audio a row wide. */
export function MediaLibraryItem({
	item,
	menu,
	onDelete,
	children,
}: MediaTileProps) {
	return item.kind === "audio" ? (
		<MediaAudioRow item={item} menu={menu} onDelete={onDelete} />
	) : (
		<LibraryMediaTile item={item} menu={menu} onDelete={onDelete}>
			{children}
		</LibraryMediaTile>
	);
}
