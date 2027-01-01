"use client";

import upperFirst from "lodash/upperFirst";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import {
	Image,
	Search,
	StockAlt,
	Video,
	Volume2,
	type IconComponent,
} from "@/components/ui/icon";
import {
	MediaToggle,
	type MediaToggleOption,
} from "@/components/ui/media-toggle";
import { SearchField } from "@/components/ui/search-field";
import { UploadKindSchema, type UploadKind } from "@/lib/upload/upload-files";

/** `columns` is how many fit a row of a library. */
export const MEDIA_KINDS: Record<
	UploadKind,
	{ label: string; Icon: IconComponent; columns: 1 | 2 }
> = {
	image: { label: "Images", Icon: Image, columns: 2 },
	video: { label: "Videos", Icon: Video, columns: 1 },
	audio: { label: "Audio", Icon: Volume2, columns: 1 },
};

/** What a library's toggle shows: one kind, or every kind the library takes. */
export type MediaFilter = UploadKind | "all";

export const shownKinds = (
	filter: MediaFilter,
	kinds: readonly UploadKind[],
): readonly UploadKind[] => (filter === "all" ? kinds : [filter]);

/** What the filter's media are called in a sentence, e.g. "images", or "media" for all of them. */
export const filterNoun = (filter: MediaFilter) =>
	filter === "all" ? "media" : MEDIA_KINDS[filter].label.toLowerCase();

/** What a library shows when it has nothing to show. */
export function EmptyLibrary({
	kind,
	query,
}: {
	kind: MediaFilter;
	query: string;
}) {
	const sought = query.trim();
	const noun = filterNoun(kind);
	return sought ? (
		<EmptyState
			icon={Search}
			title={`Nothing matches "${sought}"`}
			description="Try a different name"
		/>
	) : (
		<EmptyState
			icon={Search}
			title={`No ${noun} yet`}
			description={`${upperFirst(noun)} you upload or generate show up here`}
		/>
	);
}

const ALL_OPTION: MediaToggleOption<MediaFilter> = {
	value: "all",
	label: "All",
	icon: StockAlt,
};

const KIND_OPTIONS = UploadKindSchema.options.map((kind) => ({
	value: kind,
	label: MEDIA_KINDS[kind].label,
	icon: MEDIA_KINDS[kind].Icon,
}));

/** A library's search by name beside the toggle for which of its `kinds` it shows, all of them first, then any `children`. */
export function MediaLibraryFilter({
	kind,
	kinds = UploadKindSchema.options,
	onKindChange,
	query,
	onQueryChange,
	children,
}: {
	kind: MediaFilter;
	kinds?: readonly UploadKind[];
	onKindChange: (kind: MediaFilter) => void;
	query: string;
	onQueryChange: (query: string) => void;
	children?: ReactNode;
}) {
	const label = filterNoun(kind);
	return (
		<div className="flex flex-wrap items-center gap-2">
			<div className="min-w-40 flex-1">
				<SearchField
					size="sm"
					value={query}
					onChange={(event) => onQueryChange(event.target.value)}
					placeholder={`Search ${label}…`}
					aria-label={`Search ${label} by name`}
					autoComplete="off"
					spellCheck={false}
				/>
			</div>
			<div className="flex items-center gap-2">
				{kinds.length > 1 && (
					<MediaToggle
						ariaLabel="Media type"
						value={kind}
						onChange={onKindChange}
						options={[
							ALL_OPTION,
							...KIND_OPTIONS.filter((option) => kinds.includes(option.value)),
						]}
					/>
				)}
				{children}
			</div>
		</div>
	);
}
