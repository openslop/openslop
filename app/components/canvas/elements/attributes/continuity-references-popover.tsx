"use client";

import { Image } from "@/components/ui/icon";
import { isToggleOn, type GeneratableElement } from "@/lib/canvas/types";
import {
	CONTINUITY_ATTR,
	CONTINUITY_FRAMES,
} from "@/lib/connectors/video/start-frame";
import { cn } from "@/lib/utils";
import { ThumbnailGrid } from "@/components/ui/thumbnail";
import { ViewableTile } from "../asset-tiles";
import {
	AddedReferences,
	ReferenceImagesPopover,
	type ReferenceImagesPopoverProps,
} from "./reference-images-popover";
import {
	usePreviousPictureCount,
	usePreviousPictures,
	type PreviousPictures,
} from "./use-previous-pictures";

function caption(previous: PreviousPictures, linked: boolean) {
	if (previous.kind === "loading") return "Loading the previous scene…";
	if (previous.kind === "empty") return previous.reason;
	if (!linked) return "Unlinked from the previous scene";
	return `+${previous.pictures.length} from the previous scene`;
}

export function ContinuityReferencesPopover(
	popover: ReferenceImagesPopoverProps,
) {
	const linked = isToggleOn(
		popover.element.generationAttributes?.[CONTINUITY_ATTR],
	);
	const count = usePreviousPictureCount(popover.element, CONTINUITY_FRAMES);

	return (
		<ReferenceImagesPopover {...popover} added={linked ? count : 0}>
			<ContinuityPictures element={popover.element} linked={linked} />
		</ReferenceImagesPopover>
	);
}

function ContinuityPictures({
	element,
	linked,
}: {
	element: GeneratableElement;
	linked: boolean;
}) {
	const previous = usePreviousPictures(element, CONTINUITY_FRAMES);
	const pictures = previous.kind === "ready" ? previous.pictures : [];
	return (
		<AddedReferences caption={caption(previous, linked)}>
			{pictures.length > 0 && (
				<div className={cn("transition-opacity", !linked && "opacity-40")}>
					<ThumbnailGrid columns={2}>
						{pictures.map(({ name, url }) => (
							<ViewableTile
								key={url}
								name={name}
								previewUrl={url}
								context="Continuity"
								Icon={Image}
							/>
						))}
					</ThumbnailGrid>
				</div>
			)}
		</AddedReferences>
	);
}
