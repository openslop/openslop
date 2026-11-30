"use client";

import { useState, type ReactNode } from "react";
import { StockAlt, PlusCircle, Upload, Wand2 } from "@/components/ui/icon";
import { TooltipIconButton } from "@/components/ui/icon-button";
import {
	Popover,
	PopoverContent,
	PopoverHeader,
	PopoverTrigger,
} from "@/components/ui/popover";
import { MediaToggle } from "@/components/ui/media-toggle";
import {
	ThumbnailGrid,
	THUMBNAIL_POPOVER_WIDTH,
} from "@/components/ui/thumbnail";
import { findMedia, type MediaItem } from "@/lib/project/media";
import { useMediaUpload } from "@/lib/project/use-media-upload";
import { useProject } from "@/lib/project/use-project";
import { createRequiredContext } from "@/lib/components/create-required-context";
import type { UploadKind } from "@/lib/upload/upload-files";
import { useEditorPanel } from "../panel/editor-panel-context";
import { LoadRequestItem, useLoadRequest } from "../media/load-request";
import { MediaAssetTile } from "./asset-tiles";
import { EmptyLibrary, KIND_OPTIONS, MediaSearch } from "./media-kinds";
import { uploadingTiles } from "./uploading-tile";

/** Choosing the tile uses the media for whatever asked; its request waits in the menu. */
function MediaChoice({
	item,
	onPick,
}: {
	item: MediaItem;
	onPick: () => void;
}) {
	const request = useLoadRequest(item);
	return (
		<MediaAssetTile
			item={item}
			primary={{ label: "Use this", icon: PlusCircle, onSelect: onPick }}
			menu={request && <LoadRequestItem {...request} />}
		/>
	);
}

type MediaUpload = ReturnType<typeof useMediaUpload>;

/** Mounted only while the popover is open, so a closed picker reads no media. */
function MediaChoices({
	kinds,
	upload,
	onPick,
}: {
	kinds: readonly UploadKind[];
	upload: MediaUpload;
	onPick: (url: string) => void;
}) {
	const [query, setQuery] = useState("");
	const [selectedKind, setSelectedKind] = useState<UploadKind>(
		kinds[0] ?? "image",
	);
	const media = useProject((state) => state.media);
	const items = findMedia(media, selectedKind, query);
	return (
		<>
			<div className="flex items-center gap-1">
				<div className="min-w-0 flex-1">
					<MediaSearch
						kind={selectedKind}
						query={query}
						onQueryChange={setQuery}
					/>
				</div>
				{kinds.length > 1 && (
					<MediaToggle
						ariaLabel="Media type"
						value={selectedKind}
						onChange={setSelectedKind}
						options={KIND_OPTIONS.filter((option) =>
							kinds.includes(option.value),
						)}
					/>
				)}
				<TooltipIconButton
					label={`Upload ${selectedKind}`}
					variant="inherit"
					disabled={upload.uploading.length > 0}
					onClick={upload.openPicker}
				>
					<Upload />
				</TooltipIconButton>
			</div>
			<div
				className="-mx-1 mt-2 max-h-80 overflow-y-auto overscroll-contain px-1"
				{...upload.dropZoneProps}
			>
				{items.length === 0 && upload.uploading.length === 0 ? (
					<EmptyLibrary kind={selectedKind} query={query} />
				) : (
					<ThumbnailGrid columns={2}>
						{uploadingTiles(upload.uploading)}
						{items.map((item) => (
							<MediaChoice
								key={item.name}
								item={item}
								onPick={() => onPick(item.url)}
							/>
						))}
					</ThumbnailGrid>
				)}
			</div>
		</>
	);
}

const [UploadingContext, useMediaPickerUploading] =
	createRequiredContext<boolean>("MediaPicker");
/** Whether the picker's upload is still landing, for a trigger that shows it. */
export { useMediaPickerUploading };

/** A slot takes one piece of media; a list takes every file uploaded at once. */
type PickTarget =
	| { onPick: (url: string) => void | Promise<void>; onPickMany?: never }
	| { onPickMany: (urls: string[]) => void | Promise<void>; onPick?: never };

type PickerOptions = { kinds: readonly UploadKind[] } & PickTarget;

/** A picker's open state and upload, for a caller that also needs to see the upload landing. */
export function useMediaPicker({ kinds, ...target }: PickerOptions) {
	const [open, setOpen] = useState(false);
	const pick = (urls: string[]) => {
		setOpen(false);
		if (target.onPickMany) void target.onPickMany(urls);
		else if (urls[0]) void target.onPick(urls[0]);
	};
	// Outlives the popover, so an upload still running when it closes lands.
	const upload = useMediaUpload({
		kinds,
		multiple: target.onPickMany !== undefined,
		onUpload: pick,
	});
	return { kinds, open, setOpen, pick, upload };
}

/** The popover over a picker from `useMediaPicker`, opened by its `children`. */
export function MediaPickerPopover({
	picker: { kinds, open, setOpen, pick, upload },
	children,
}: {
	picker: ReturnType<typeof useMediaPicker>;
	children: ReactNode;
}) {
	const { setActive } = useEditorPanel();
	return (
		<Popover open={open} onOpenChange={setOpen}>
			{upload.inputElement}
			<UploadingContext value={upload.uploading.length > 0}>
				<PopoverTrigger asChild>{children}</PopoverTrigger>
			</UploadingContext>
			<PopoverContent align="end" className={THUMBNAIL_POPOVER_WIDTH}>
				<PopoverHeader
					title="Media"
					icon={StockAlt}
					action={
						<TooltipIconButton
							label="Generate"
							variant="inherit"
							onClick={() => {
								setOpen(false);
								setActive("media");
							}}
						>
							<Wand2 />
						</TooltipIconButton>
					}
				/>
				<MediaChoices
					kinds={kinds}
					upload={upload}
					onPick={(url) => pick([url])}
				/>
			</PopoverContent>
		</Popover>
	);
}

/** Supplies media from the project's own, the computer or the Media panel, picked in a popover its `children` open. */
export function MediaPicker({
	children,
	...options
}: PickerOptions & { children: ReactNode }) {
	return (
		<MediaPickerPopover picker={useMediaPicker(options)}>
			{children}
		</MediaPickerPopover>
	);
}
