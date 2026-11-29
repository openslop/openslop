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
import { deleteArtStyle } from "./delete-asset";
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

type NamedTileProps = TileProps & { name: string; onDelete: () => void };

/** A named asset by its image, or a character by their voice when they have no avatar. */
export function NamedAssetTile({ name, ...tile }: NamedTileProps) {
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
			{...tile}
		/>
	) : (
		<AssetTile
			name={name}
			Icon={Mic}
			fallback="icon"
			primary={opensEditor(name, () => editAsset("asset_voice", name))}
			{...tile}
		/>
	);
}

type ReferenceTileProps = { url: string; index: number; onRemove: () => void };

/** What every reference image's tile shares; its corner button takes it off the references. */
const referenceTile = ({ url, index, onRemove }: ReferenceTileProps) => ({
	name: `Reference ${index + 1}`,
	previewUrl: url,
	Icon: Image,
	onRemove,
	removeFrom: "references",
});

/** A reference image whose face shows it larger. */
export function ReferenceTile(props: ReferenceTileProps) {
	return <ViewableTile {...referenceTile(props)} context="Reference image" />;
}

/** A project reference image on the canvas strip or the assets panel, where choosing it edits the references. */
export function ReferenceAssetTile(props: ReferenceTileProps) {
	const { editAsset } = useAssetEditors();
	const tile = referenceTile(props);
	return (
		<AssetTile
			{...tile}
			primary={opensEditor(tile.name, () => editAsset("asset_references"))}
		/>
	);
}

type MediaTileProps = TileProps & {
	item: MediaItem;
	menu?: ReactNode;
	onDelete?: () => void;
};

type MediaAssetTileProps = MediaTileProps & {
	primary: TilePrimary | undefined;
};

/** A picture or video whose face shows it larger unless the caller gives the face a job, which moves View larger to the ⋮. */
function VisualMediaTile({
	item: { name, kind, url, createdAt, costUsd },
	primary,
	menu,
	onDelete,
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
					primary && largeView.menuItem ? (
						<>
							{largeView.menuItem}
							{menu}
						</>
					) : (
						menu
					)
				}
				onDelete={onDelete}
			>
				{children}
			</AssetTile>
			{largeView.dialog}
		</>
	);
}

/** A piece of the project's media as a small tile; audio has no picture, so only its icon. */
export function MediaAssetTile(props: MediaAssetTileProps) {
	const { item, primary, menu, onDelete, children } = props;
	const { kind } = item;
	return kind === "audio" ? (
		<AssetTile
			name={item.name}
			Icon={MEDIA_KINDS.audio.Icon}
			fallback="icon"
			primary={primary}
			menu={menu}
			onDelete={onDelete}
		>
			{children}
		</AssetTile>
	) : (
		<VisualMediaTile {...props} item={{ ...item, kind }} />
	);
}

/** Media as a library shows it: a video's face plays it in place, anything else's loads its request, which is otherwise in the menu. */
export function LibraryMediaTile({
	item,
	menu,
	onDelete,
	children,
}: MediaTileProps) {
	const [playing, setPlaying] = useState(false);
	const request = useLoadRequest(item);
	const play: TilePrimary | undefined =
		item.kind === "video"
			? {
					label: `${playing ? "Stop" : "Play"} ${item.name}`,
					icon: playing ? Stop : Play,
					onSelect: () => setPlaying(!playing),
				}
			: undefined;
	return (
		<MediaAssetTile
			item={item}
			primary={play ?? request}
			menu={
				play && request ? (
					<>
						<LoadRequestItem {...request} />
						{menu}
					</>
				) : (
					menu
				)
			}
			onDelete={onDelete}
		>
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
