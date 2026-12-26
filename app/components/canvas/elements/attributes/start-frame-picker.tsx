"use client";

import { useSlateStatic } from "slate-react";
import { Forbidden, Image, Transition } from "@/components/ui/icon";
import { ICON_SIZES } from "@/components/ui/icon-button";
import { keepFocus } from "@/components/ui/keep-focus";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import {
	ThumbnailCaption,
	ThumbnailFace,
	ThumbnailGrid,
	ThumbnailRadio,
	ThumbnailRadioGrid,
	THUMBNAIL_POPOVER_WIDTH,
} from "@/components/ui/thumbnail";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import { isContentElement } from "@/lib/canvas/guards";
import type { GeneratableElement } from "@/lib/canvas/types";
import { MediaWithSkeleton } from "@/lib/components/media-with-skeleton";
import {
	type FrameSource,
	frameSource,
	NO_FRAME,
	PREVIOUS_VISUAL,
	START_FRAME,
	UPLOADED_FRAME_ATTR,
} from "@/lib/connectors/video/start-frame";
import { ViewableTile } from "../asset-tiles";
import { PictureAvatar } from "../picture-avatar";
import { MediaPicker } from "../media-picker";
import { AddButton } from "@/components/ui/add-button";
import { TileActions, TileCorner, useViewLarger } from "../tile-actions";
import { UploadedTileBadge } from "../uploaded-badge";
import type { AttributeTarget, LaidOutTarget } from "./attribute-target";
import { AttributePopoverSection, AttributeTrigger } from "./attribute-trigger";
import { usePreviousPictures } from "./use-previous-pictures";

const FRAME_SOURCE_LABEL: Record<FrameSource["kind"], string> = {
	none: "None",
	previous: "Previous scene",
	upload: "Uploaded picture",
};

function FramePictureActions({
	picture,
	label,
	onRemove,
}: {
	picture: string;
	label: string;
	onRemove?: () => void;
}) {
	const largeView = useViewLarger({
		src: picture,
		kind: "image",
		name: label,
		context: "Start frame",
	});
	return (
		<>
			<TileCorner>
				<TileActions
					name={label}
					onRemove={onRemove}
					menu={largeView.menuItem}
				/>
			</TileCorner>
			{largeView.dialog}
		</>
	);
}

function FrameTile({
	kind,
	onSelect,
	picture,
	onRemove,
	children,
}: {
	kind: FrameSource["kind"];
	onSelect: () => void;
	picture?: string;
	onRemove?: () => void;
	children?: React.ReactNode;
}) {
	const label = FRAME_SOURCE_LABEL[kind];
	return (
		<div className="group/tile relative">
			<ThumbnailRadio
				value={kind}
				aria-label={label}
				onMouseDown={keepFocus}
				onClick={onSelect}
				className="focus-ring"
			>
				<ThumbnailFace>
					{picture ? (
						<>
							<MediaWithSkeleton outputKind="image" src={picture} alt="" />
							<TileCorner position="bottom-right">
								<UploadedTileBadge url={picture} />
							</TileCorner>
						</>
					) : (
						children
					)}
				</ThumbnailFace>
				<ThumbnailCaption>{label}</ThumbnailCaption>
			</ThumbnailRadio>
			{picture && (
				<FramePictureActions
					picture={picture}
					label={label}
					onRemove={onRemove}
				/>
			)}
		</div>
	);
}

function PreviousFrameTile({
	element,
	onSelect,
}: {
	element: GeneratableElement;
	onSelect: () => void;
}) {
	const previous = usePreviousPictures(element, [START_FRAME]);
	const [opening] = previous.kind === "ready" ? previous.pictures : [];
	return (
		<FrameTile kind="previous" onSelect={onSelect} picture={opening?.url}>
			{previous.kind === "loading" ? (
				<Skeleton className="absolute inset-0" />
			) : (
				<Transition size={20} />
			)}
		</FrameTile>
	);
}

/** An upload is kept while another choice is made so it can be chosen again. */
function StartFrameOptions({ element, attrKey, label }: AttributeTarget) {
	const editor = useSlateStatic();
	const source = frameSource(element.generationAttributes?.[attrKey]);
	// Sloppy sets a picture as the start frame without remembering it as the upload.
	const uploaded =
		element.layoutAttributes?.[UPLOADED_FRAME_ATTR] ??
		(source.kind === "upload" ? source.url : undefined);
	const setFrame = (next: string, upload = uploaded ?? null) =>
		mergeAttrs(editor, element.id, {
			[attrKey]: next,
			[UPLOADED_FRAME_ATTR]: upload,
		});

	return (
		<AttributePopoverSection
			title={label}
			action={
				<MediaPicker kinds={["image"]} onPick={(url) => setFrame(url, url)}>
					<AddButton label="Add start frame" />
				</MediaPicker>
			}
		>
			<ThumbnailRadioGrid columns={2} value={source.kind} aria-label={label}>
				<FrameTile kind="none" onSelect={() => setFrame(NO_FRAME)}>
					<Forbidden size={20} />
				</FrameTile>
				{isContentElement(element) && (
					<PreviousFrameTile
						element={element}
						onSelect={() => setFrame(PREVIOUS_VISUAL)}
					/>
				)}
				{uploaded && (
					<FrameTile
						kind="upload"
						onSelect={() => setFrame(uploaded)}
						picture={uploaded}
						onRemove={() => setFrame(NO_FRAME, null)}
					/>
				)}
			</ThumbnailRadioGrid>
		</AttributePopoverSection>
	);
}

/** A draft opens on a picture or on nothing: it has no scene before it to choose instead. */
export function DraftStartFrame({
	element,
	attrKey,
	label,
	Section,
}: LaidOutTarget) {
	const editor = useSlateStatic();
	const source = frameSource(element.generationAttributes?.[attrKey]);
	const setFrame = (url: string | null) =>
		mergeAttrs(editor, element.id, {
			[attrKey]: url ?? NO_FRAME,
			[UPLOADED_FRAME_ATTR]: url,
		});
	return (
		<Section
			title={label}
			action={
				<MediaPicker kinds={["image"]} onPick={setFrame}>
					<AddButton label="Add start frame" />
				</MediaPicker>
			}
		>
			{source.kind === "upload" && (
				<ThumbnailGrid columns={2}>
					<ViewableTile
						name={label}
						previewUrl={source.url}
						context="Start frame"
						Icon={Image}
						onRemove={() => setFrame(null)}
					/>
				</ThumbnailGrid>
			)}
		</Section>
	);
}

const leadAvatar = "rounded-sm";

function PreviousFrameLead({ element }: { element: GeneratableElement }) {
	const previous = usePreviousPictures(element, [START_FRAME]);
	const [opening] = previous.kind === "ready" ? previous.pictures : [];
	return (
		<PictureAvatar
			src={opening?.url}
			size="xs"
			className={leadAvatar}
			fallback={<Transition size={ICON_SIZES.sm} />}
		/>
	);
}

function FrameSourceLead({
	element,
	source,
}: {
	element: GeneratableElement;
	source: FrameSource;
}) {
	if (source.kind === "upload")
		return <PictureAvatar src={source.url} size="xs" className={leadAvatar} />;
	if (source.kind === "previous")
		return <PreviousFrameLead element={element} />;
	return <Forbidden size={ICON_SIZES.sm} />;
}

export function StartFramePicker(target: AttributeTarget) {
	const source = frameSource(
		target.element.generationAttributes?.[target.attrKey],
	);
	const summary = FRAME_SOURCE_LABEL[source.kind];
	return (
		<Popover>
			<AttributeTrigger
				tooltip={`${target.label}: ${summary}`}
				lead={<FrameSourceLead element={target.element} source={source} />}
			>
				{source.kind !== "none" && summary}
			</AttributeTrigger>
			<PopoverContent align="end" className={THUMBNAIL_POPOVER_WIDTH}>
				<StartFrameOptions {...target} />
			</PopoverContent>
		</Popover>
	);
}
