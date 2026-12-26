"use client";

import type { ReactNode } from "react";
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
	usePreviousPictures,
	type PreviousPictures,
} from "./use-previous-pictures";

function caption(previous: PreviousPictures, linked: boolean) {
	if (previous.kind === "loading") return "Loading the previous scene…";
	if (previous.kind === "empty") return previous.reason;
	if (!linked) return "Unlinked from the previous scene";
	return `+${previous.pictures.length} from the previous scene`;
}

/** The trigger decodes the previous scene only while linked; the popover decodes it once open. */
export function ContinuityReferencesPopover({
	toggle,
	...popover
}: ReferenceImagesPopoverProps & { toggle: ReactNode }) {
	const linked = isToggleOn(
		popover.element.generationAttributes?.[CONTINUITY_ATTR],
	);
	const linkedPictures = usePreviousPictures(
		popover.element,
		linked ? CONTINUITY_FRAMES : [],
	);
	const added =
		linked && linkedPictures.kind === "ready"
			? linkedPictures.pictures.length
			: 0;

	return (
		<ReferenceImagesPopover {...popover} added={added}>
			<ContinuityPictures
				element={popover.element}
				linked={linked}
				toggle={toggle}
			/>
		</ReferenceImagesPopover>
	);
}

function ContinuityPictures({
	element,
	linked,
	toggle,
}: {
	element: GeneratableElement;
	linked: boolean;
	toggle: ReactNode;
}) {
	const previous = usePreviousPictures(element, CONTINUITY_FRAMES);
	const pictures = previous.kind === "ready" ? previous.pictures : [];
	return (
		<AddedReferences caption={caption(previous, linked)} action={toggle}>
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
