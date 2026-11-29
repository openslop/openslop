"use client";

import { AddButton } from "@/components/ui/add-button";
import { useReferenceImages } from "@/app/components/canvas/hooks/use-reference-images";
import { FieldHeader, FieldLabel } from "../named-asset/fields";
import { MediaPicker } from "../media-picker";
import { ReferenceTile } from "../asset-tiles";
import { TileRow } from "../attributes/tile-row";
import { NoReferenceImages } from "../reference-images";

export function ReferenceImages() {
	const { urls, add, remove } = useReferenceImages();
	return (
		<section aria-label="Project references" className="flex flex-col gap-2">
			<FieldHeader
				aside={
					<MediaPicker kind="image" onPickMany={add}>
						<AddButton label="Add project reference" />
					</MediaPicker>
				}
			>
				<FieldLabel info="Added to every image and video in the project as a reference, so use them rarely">
					Project references
				</FieldLabel>
			</FieldHeader>
			{urls.length === 0 ? (
				<NoReferenceImages />
			) : (
				<TileRow>
					{urls.map((url, index) => (
						<ReferenceTile
							key={url}
							url={url}
							index={index}
							onRemove={() => remove(index)}
						/>
					))}
				</TileRow>
			)}
		</section>
	);
}
