"use client";

import { useSlateStatic } from "slate-react";
import { addElementReferences } from "@/lib/canvas/asset-ops";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import { Image as ImageIcon, RotateCcw } from "@/components/ui/icon";
import {
	ASSET_KIND_SPECS,
	resolveElementReferences,
} from "@/lib/canvas/assets";
import { AvatarGroup } from "@/components/ui/avatar";
import { ICON_SIZES, TooltipIconButton } from "@/components/ui/icon-button";
import { Popover, PopoverContent } from "@/components/ui/popover";
import {
	THUMBNAIL_POPOVER_WIDTH,
	ThumbnailGrid,
} from "@/components/ui/thumbnail";
import { serializeReferenceImages } from "@/lib/connectors/attributes/reference-images";
import { useImageAsset } from "@/app/components/canvas/hooks/use-image-asset";
import { useReferenceImages } from "@/app/components/canvas/hooks/use-reference-images";
import { MediaPicker } from "../media-picker";
import { AddButton } from "@/components/ui/add-button";
import { ASSET_KIND_ICONS } from "../asset-kinds";
import { ReferenceTile, ViewableTile } from "../asset-tiles";
import { NamedAssetImage, PictureAvatar } from "../named-asset-image";
import { NoReferenceImages } from "../reference-images";
import type { GeneratableElement } from "@/lib/canvas/types";
import type { AttributeTarget, LaidOutTarget } from "./attribute-target";
import { AttributePopoverSection, AttributeTrigger } from "./attribute-trigger";
import { useTaggedImageAssets } from "./use-tagged-image-assets";

export type ReferenceImagesPopoverProps = AttributeTarget & {
	/** References the element adds beyond these, counted in the summary. */
	added?: number;
	children?: React.ReactNode;
};

const summarize = (urls: string[], overridden: boolean) => {
	if (!overridden) return `Project (${urls.length})`;
	return urls.length ? `${urls.length} custom` : "None";
};

function useElementReferences({ element, attrKey }: AttributeTarget) {
	const { urls: projectUrls } = useReferenceImages();
	const { urls, overridden } = resolveElementReferences(
		element,
		attrKey,
		projectUrls,
	);
	return {
		urls,
		overridden,
		caption: overridden ? "Custom references" : "Using project references",
		summary: summarize(urls, overridden),
	};
}

/**
 * The element's reference images as tiles, under the menu that adds more. With no
 * override they are the project's; the first add or remove copies them onto it.
 * Under them, read-only, the images its tagged named assets add.
 */
export function ReferenceImagesEditor({
	Section,
	empty,
	...target
}: LaidOutTarget & { empty?: React.ReactNode }) {
	const { element, attrKey, label } = target;
	const editor = useSlateStatic();
	const { urls, overridden, caption } = useElementReferences(target);
	const setOverride = (next: string[] | null) =>
		mergeAttrs(editor, element.id, {
			[attrKey]: next && serializeReferenceImages(next),
		});
	return (
		<Section
			title={label}
			action={
				<>
					{overridden && (
						<TooltipIconButton
							label="Reset references"
							variant="inherit"
							onClick={() => setOverride(null)}
						>
							<RotateCcw />
						</TooltipIconButton>
					)}
					<MediaPicker
						kinds={["image"]}
						onPickMany={(picked) =>
							addElementReferences(editor, element.id, attrKey, picked)
						}
					>
						<AddButton label="Add reference image" />
					</MediaPicker>
				</>
			}
		>
			<p className="mb-2 text-label">{caption}</p>
			{urls.length > 0 ? (
				<ThumbnailGrid columns={2}>
					{urls.map((url, index) => (
						<ReferenceTile
							key={url}
							url={url}
							index={index}
							onRemove={() => setOverride(urls.filter((_, i) => i !== index))}
						/>
					))}
				</ThumbnailGrid>
			) : (
				empty
			)}
			<TaggedReferences element={element} />
		</Section>
	);
}

/** References generation adds on its own, under the element's: read-only. */
export function AddedReferences({
	caption,
	action,
	children,
}: {
	caption: string;
	action?: React.ReactNode;
	children?: React.ReactNode;
}) {
	return (
		<section className="mt-3 border-t border-border pt-3">
			<div className="mb-2 flex items-center justify-between gap-2">
				<p className="text-label">{caption}</p>
				{action}
			</div>
			{children}
		</section>
	);
}

function TaggedImageAssetTile({ name }: { name: string }) {
	const { url, kind } = useImageAsset(name);
	if (!url || !kind) return null;
	return (
		<ViewableTile
			name={name}
			previewUrl={url}
			context={ASSET_KIND_SPECS[kind].label}
			Icon={ASSET_KIND_ICONS[kind]}
		/>
	);
}

function TaggedReferences({ element }: { element: GeneratableElement }) {
	const tagged = useTaggedImageAssets(element);
	if (tagged.count === 0) return null;
	return (
		<AddedReferences caption={`+${tagged.count} from tagged assets`}>
			<ThumbnailGrid columns={2}>
				{tagged.names.map((name) => (
					<TaggedImageAssetTile key={name} name={name} />
				))}
			</ThumbnailGrid>
		</AddedReferences>
	);
}

const LEAD_PICTURES = 3;

/** The first few pictures the generation is sent, the element's before its tagged assets'. */
function ReferencesLead({
	urls,
	tagged,
}: {
	urls: string[];
	tagged: string[];
}) {
	if (urls.length + tagged.length === 0)
		return <ImageIcon size={ICON_SIZES.sm} />;
	const avatar = "rounded-sm";
	return (
		<AvatarGroup className="-space-x-1.5 *:data-[slot=avatar]:ring-1 *:data-[slot=avatar]:ring-element-card">
			{urls.slice(0, LEAD_PICTURES).map((url) => (
				<PictureAvatar key={url} src={url} size="xs" className={avatar} />
			))}
			{tagged.slice(0, Math.max(0, LEAD_PICTURES - urls.length)).map((name) => (
				<NamedAssetImage key={name} name={name} size="xs" className={avatar} />
			))}
		</AvatarGroup>
	);
}

export function ReferenceImagesPopover({
	added = 0,
	children,
	...target
}: ReferenceImagesPopoverProps) {
	const references = useElementReferences(target);
	const tagged = useTaggedImageAssets(target.element);
	const total = added + tagged.count;
	const summary = references.summary + (total > 0 ? ` + ${total}` : "");
	const count = references.urls.length + total;

	return (
		<Popover>
			<AttributeTrigger
				tooltip={`${target.label}: ${summary}`}
				lead={<ReferencesLead urls={references.urls} tagged={tagged.names} />}
			>
				{count || "None"}
			</AttributeTrigger>
			<PopoverContent align="end" className={THUMBNAIL_POPOVER_WIDTH}>
				<ReferenceImagesEditor
					{...target}
					Section={AttributePopoverSection}
					empty={<NoReferenceImages />}
				/>
				{children}
			</PopoverContent>
		</Popover>
	);
}
