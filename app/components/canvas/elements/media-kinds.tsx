"use client";

import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/empty-state";
import {
	Image,
	Search,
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

export type MediaKindFilter = UploadKind | "all";

/** `columns` is how many fit a row of a library. */
export const MEDIA_KINDS: Record<
	UploadKind,
	{ label: string; Icon: IconComponent; columns: 1 | 2 }
> = {
	image: { label: "Images", Icon: Image, columns: 2 },
	video: { label: "Videos", Icon: Video, columns: 1 },
	audio: { label: "Audio", Icon: Volume2, columns: 1 },
};

const FILTER_LABELS: Record<MediaKindFilter, string> = {
	all: "Media",
	image: MEDIA_KINDS.image.label,
	video: MEDIA_KINDS.video.label,
	audio: MEDIA_KINDS.audio.label,
};

/** What a library shows when it has nothing to show. */
export function EmptyLibrary({
	kind,
	query,
}: {
	kind: MediaKindFilter;
	query: string;
}) {
	const sought = query.trim();
	const label = FILTER_LABELS[kind];
	return sought ? (
		<EmptyState
			icon={Search}
			title={`Nothing matches "${sought}"`}
			description="Try a different name"
		/>
	) : (
		<EmptyState
			icon={Search}
			title={`No ${label.toLowerCase()} yet`}
			description={`${label} you upload or generate show up here`}
		/>
	);
}

const ALL_OPTION: MediaToggleOption<MediaKindFilter> = {
	value: "all",
	label: "All",
	text: "All",
};

const KIND_OPTIONS = UploadKindSchema.options.map((kind) => ({
	value: kind,
	label: MEDIA_KINDS[kind].label,
	icon: MEDIA_KINDS[kind].Icon,
}));

/** A library's search by name beside the toggle for which of its `kinds` it shows, then any `children`. */
export function MediaLibraryFilter({
	kind,
	kinds = UploadKindSchema.options,
	onKindChange,
	query,
	onQueryChange,
	children,
}: {
	kind: MediaKindFilter;
	kinds?: readonly UploadKind[];
	onKindChange: (kind: MediaKindFilter) => void;
	query: string;
	onQueryChange: (query: string) => void;
	children?: ReactNode;
}) {
	const label = FILTER_LABELS[kind].toLowerCase();
	return (
		<div className="flex flex-wrap items-center gap-2">
			<div className="min-w-28 flex-1">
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
			{(kinds.length > 1 || children) && (
				<div className="flex shrink-0 items-center gap-2">
					{kinds.length > 1 && (
						<MediaToggle
							ariaLabel="Media type"
							value={kind}
							onChange={onKindChange}
							options={[
								ALL_OPTION,
								...KIND_OPTIONS.filter((option) =>
									kinds.includes(option.value),
								),
							]}
						/>
					)}
					{children}
				</div>
			)}
		</div>
	);
}
