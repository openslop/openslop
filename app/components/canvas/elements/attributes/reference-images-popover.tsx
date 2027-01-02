"use client";

import compact from "lodash/compact";
import isEqual from "lodash/isEqual";
import { useSlateSelector, useSlateStatic } from "slate-react";
import { useShallow } from "zustand/react/shallow";
import { addElementReferences } from "@/lib/canvas/asset-ops";
import { mergeAttrs } from "@/lib/canvas/editor-ops";
import { Image as ImageIcon, RotateCcw } from "@/components/ui/icon";
import {
	ASSET_KIND_SPECS,
	findImageAsset,
	resolveElementReferences,
} from "@/lib/canvas/assets";
import { AvatarGroup } from "@/components/ui/avatar";
import { ICON_SIZES, TooltipIconButton } from "@/components/ui/icon-button";
import { Popover, PopoverContent } from "@/components/ui/popover";
import {
	THUMBNAIL_POPOVER_WIDTH,
	ThumbnailGrid,
} from "@/components/ui/thumbnail";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { serializeReferenceImages } from "@/lib/connectors/attributes/reference-images";
import { referencedNames } from "@/lib/connectors/name-refs";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { getPromptText } from "@/lib/generation/inputs";
import { useImageAsset } from "@/app/components/canvas/hooks/use-image-asset";
import { useReferenceImages } from "@/app/components/canvas/hooks/use-reference-images";
import { MediaPicker } from "../media-picker";
import { AddButton } from "@/components/ui/add-button";
import { ASSET_KIND_ICONS } from "../asset-kinds";
import { ReferenceTile, ViewableTile } from "../asset-tiles";
import { NamedAssetImage } from "../named-asset-image";
import { PictureAvatar } from "../picture-avatar";
import { NoReferenceImages } from "../reference-images";
import type { GeneratableElement } from "@/lib/canvas/types";
import type { AttributeTarget, LaidOutTarget } from "./attribute-target";
import {
	AttributePopoverSection,
	AttributeTrigger,
	LEAD_AVATAR,
	summaryOf,
} from "./attribute-trigger";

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

/** The named assets tagged in the prompt that have an image, which generation adds as references. */
function useTaggedImageAssets(element: GeneratableElement): string[] {
	const names = referencedNames(getPromptText(element));
	const assets = useSlateSelector(
		(editor) =>
			compact(
				names.map((name) => {
					const id = findImageAsset(editor.children, name)?.id;
					return id && { name, id };
				}),
			),
		isEqual,
	);
	return useQueueSelector(
		useShallow((q) =>
			assets
				.filter(({ id }) => getPrimaryUrl(q.getResult(id), "image"))
				.map(({ name }) => name),
		),
	);
}

/** With no override these are the project's; the first add or remove copies them onto the element. */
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
	children,
}: {
	caption: string;
	children?: React.ReactNode;
}) {
	return (
		<section className="mt-3 border-t border-border pt-3">
			<p className="mb-2 text-label">{caption}</p>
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
	if (tagged.length === 0) return null;
	return (
		<AddedReferences caption={`+${tagged.length} from tagged assets`}>
			<ThumbnailGrid columns={2}>
				{tagged.map((name) => (
					<TaggedImageAssetTile key={name} name={name} />
				))}
			</ThumbnailGrid>
		</AddedReferences>
	);
}

const LEAD_PICTURES = 2;

function ReferencesLead({
	urls,
	tagged,
}: {
	urls: string[];
	tagged: string[];
}) {
	const lead = [
		...urls.map((url) => (
			<PictureAvatar key={url} src={url} {...LEAD_AVATAR} />
		)),
		...tagged.map((name) => (
			<NamedAssetImage key={name} name={name} {...LEAD_AVATAR} />
		)),
	].slice(0, LEAD_PICTURES);
	if (lead.length === 0) return <ImageIcon size={ICON_SIZES.sm} />;
	return <AvatarGroup>{lead}</AvatarGroup>;
}

export function ReferenceImagesPopover({
	added = 0,
	children,
	...target
}: ReferenceImagesPopoverProps) {
	const references = useElementReferences(target);
	const tagged = useTaggedImageAssets(target.element);
	const total = added + tagged.length;
	const summary = references.summary + (total > 0 ? ` + ${total}` : "");
	const count = references.urls.length + total;

	return (
		<Popover>
			<AttributeTrigger
				tooltip={summaryOf(target.label, summary)}
				lead={<ReferencesLead urls={references.urls} tagged={tagged} />}
			>
				{count ? <span className="font-numeric">{count}</span> : "None"}
			</AttributeTrigger>
			<PopoverContent
				align="end"
				aria-label={target.label}
				className={THUMBNAIL_POPOVER_WIDTH}
			>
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
