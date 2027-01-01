"use client";

import { useState, type ReactNode } from "react";
import { useSlateStatic } from "slate-react";
import { Image, Mic, Palette, Pencil, Play, Stop } from "@/components/ui/icon";
import { removeAsset } from "@/lib/canvas/asset-ops";
import { toastError } from "@/lib/toast-error";
import { toastWithUndo } from "@/lib/toast-with-undo";
import type { MediaItem } from "@/lib/project/media";
import { useImageAsset } from "../hooks/use-image-asset";
import { ASSET_KIND_ICONS } from "./asset-kinds";
import { AssetTile, type AssetTileProps } from "./asset-tile";
import { AudioCard } from "./audio-card";
import { AudioPlayer } from "./audio-player";
import { ErrorMessage } from "./generation-overlays";
import { MEDIA_KINDS } from "./media-kinds";
import type { MediaViewerProps } from "./media-viewer";
import {
	TileActionItem,
	useViewLarger,
	type TilePrimary,
} from "./tile-actions";
import { useAssetEditors } from "./asset-edit-context";
import { deleteNamedAsset } from "./delete-asset";
import { useLoadRequest } from "../media/load-request";

/** A face that opens the editor, which has View larger itself. */
const opensEditor = (name: string, onSelect: () => void): TilePrimary => ({
	label: `Edit ${name}`,
	icon: Pencil,
	onSelect,
});

/** A picture or video that can be shown larger. */
export function ViewableTile({
	context,
	createdAt,
	costUsd,
	actions = [],
	...tile
}: AssetTileProps &
	Pick<MediaViewerProps, "createdAt" | "costUsd"> & {
		previewUrl: string;
		context: string;
	}) {
	const largeView = useViewLarger({
		src: tile.previewUrl,
		kind: tile.previewKind ?? "image",
		name: tile.name,
		context,
		createdAt,
		costUsd,
	});
	return (
		<>
			<AssetTile {...tile} actions={[largeView.action, ...actions]} />
			{largeView.dialog}
		</>
	);
}

export function ArtStyleAssetTile() {
	const editor = useSlateStatic();
	const { editAsset } = useAssetEditors();
	return (
		<AssetTile
			name="Art style"
			Icon={Palette}
			fallback="icon"
			primary={opensEditor("Art style", () => editAsset("asset_style"))}
			onDelete={() =>
				toastWithUndo(
					"Deleted the art style",
					removeAsset(editor, "asset_style"),
				)
			}
		/>
	);
}

/** A named asset by its image, or a character by their voice when they have no avatar. */
export function NamedAssetTile({ name }: { name: string }) {
	const editor = useSlateStatic();
	const onDelete = () => deleteNamedAsset(editor, name);
	const { editAsset } = useAssetEditors();
	const { type, kind, url, error, job, queuedReason, cancel } =
		useImageAsset(name);
	return type && kind ? (
		<AssetTile
			name={name}
			previewUrl={url}
			Icon={ASSET_KIND_ICONS[kind]}
			job={job}
			queuedReason={queuedReason}
			onCancel={cancel}
			primary={opensEditor(name, () => editAsset(type, name))}
			onDelete={onDelete}
		>
			{error && <ErrorMessage message={error} />}
		</AssetTile>
	) : (
		<AssetTile
			name={name}
			Icon={Mic}
			fallback="icon"
			primary={opensEditor(name, () => editAsset("asset_voice", name))}
			onDelete={onDelete}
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

type MediaTileProps = Pick<
	AssetTileProps,
	"menu" | "onRemove" | "removeFrom" | "onDelete"
> & { item: MediaItem };

type MediaAssetTileProps = MediaTileProps & {
	primary?: TilePrimary;
	children?: ReactNode;
};

/** A piece of the project's media as a small tile; audio has no picture, so only its icon. */
export function MediaAssetTile({ item, ...rest }: MediaAssetTileProps) {
	const { name, kind, url, createdAt, costUsd } = item;
	const request = useLoadRequest(item);
	const tile = {
		name,
		Icon: MEDIA_KINDS[kind].Icon,
		fallback: "icon",
		actions: request && [request],
		...rest,
	} satisfies AssetTileProps;
	return kind === "audio" ? (
		<AssetTile {...tile} />
	) : (
		<ViewableTile
			{...tile}
			previewUrl={url}
			previewKind={kind}
			context="Media"
			createdAt={createdAt}
			costUsd={costUsd}
		/>
	);
}

/** Media as a library shows it: a video's face plays it in place. */
export function LibraryMediaTile({ item, ...tile }: MediaTileProps) {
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
		<MediaAssetTile item={item} primary={play} {...tile}>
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
					{request && <TileActionItem {...request} />}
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
export function MediaLibraryItem({ item, menu, onDelete }: MediaTileProps) {
	return item.kind === "audio" ? (
		<MediaAudioRow item={item} menu={menu} onDelete={onDelete} />
	) : (
		<LibraryMediaTile item={item} menu={menu} onDelete={onDelete} />
	);
}
