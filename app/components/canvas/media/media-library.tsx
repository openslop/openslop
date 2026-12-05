"use client";

import { useState } from "react";
import { useSlateSelector } from "slate-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ThumbnailGrid } from "@/components/ui/thumbnail";
import { shallow } from "zustand/shallow";
import { getAssets, requireAsset } from "@/lib/canvas/assets";
import { elementOffers } from "@/lib/canvas/element-connector";
import {
	CONTENT_TYPES,
	draftedType,
	isMediaDraftType,
	mediaDraftTypeOf,
	type MediaContentType,
} from "@/lib/canvas/types";
import { REFERENCE_IMAGES_ATTR } from "@/lib/connectors/attributes/reference-images";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import {
	findMedia,
	isFailedMedia,
	libraryEntries,
	type FailedMedia,
} from "@/lib/project/media";
import { useMediaUpload } from "@/lib/project/use-media-upload";
import { useProject } from "@/lib/project/use-project";
import { UploadKindSchema, type UploadKind } from "@/lib/upload/upload-files";
import { AssetTile } from "../elements/asset-tile";
import { AudioCard } from "../elements/audio-card";
import { ELEMENT_CONFIGS } from "../elements/element-configs";
import { GenerationIndicator } from "../elements/generation-indicator";
import { ErrorMessage } from "../elements/generation-overlays";
import {
	EmptyLibrary,
	MEDIA_KINDS,
	MediaLibraryFilter,
} from "../elements/media-kinds";
import { uploadingTiles } from "../elements/uploading-tile";
import { PanelCard } from "../panel/panel-card";
import { AddButton } from "@/components/ui/add-button";
import { LibraryTile } from "./library-tile";
import { draftIdsOf } from "./media-panel-context";
import { useGenerationJob } from "../hooks/use-generation-job";
import { useQueuedReason } from "../hooks/use-queued-reason";

function PendingTile({ id, kind }: { id: string; kind: UploadKind }) {
	const type = useSlateSelector(
		(editor) =>
			getAssets(editor.children).find((asset) => asset.id === id)?.type,
	);
	const job = useGenerationJob(id);
	const queuedReason = useQueuedReason(id);
	if (!type || !isMediaDraftType(type) || !job) return null;
	const { label, Icon } = ELEMENT_CONFIGS[draftedType(type)];
	if (kind === "audio")
		return (
			<AudioCard name={label}>
				<GenerationIndicator job={job} queuedReason={queuedReason} />
				<Skeleton className="h-5 flex-1 rounded-md" />
			</AudioCard>
		);
	return (
		<AssetTile
			name={label}
			Icon={Icon}
			fallback="icon"
			job={job}
			queuedReason={queuedReason}
		/>
	);
}

function FailedTile({ entry }: { entry: FailedMedia }) {
	const removeMedia = useProject((state) => state.removeMedia);
	const onDelete = () => removeMedia(entry.name);
	const error = <ErrorMessage message={entry.error} />;
	if (entry.kind === "audio")
		return (
			<AudioCard name={entry.name} onDelete={onDelete}>
				{error}
			</AudioCard>
		);
	return (
		<AssetTile
			name={entry.name}
			Icon={MEDIA_KINDS[entry.kind].Icon}
			fallback="icon"
			onDelete={onDelete}
		>
			{error}
		</AssetTile>
	);
}

export function MediaLibrary({ type }: { type: MediaContentType }) {
	const { outputKind } = CONTENT_TYPES[type];
	const [kind, setKind] = useState(outputKind);
	const [shownFor, setShownFor] = useState(outputKind);
	if (shownFor !== outputKind) {
		setShownFor(outputKind);
		setKind(outputKind);
	}
	const [query, setQuery] = useState("");
	const media = useProject((state) => state.media);
	const failedMedia = useProject((state) => state.failedMedia);
	const entries = findMedia(libraryEntries(media, failedMedia), kind, query);
	const { openPicker, uploading, inputElement } = useMediaUpload({
		kinds: UploadKindSchema.options,
		multiple: true,
	});
	const uploadingHere = uploading.filter((file) => file.kind === kind);
	const referencesOf = useSlateSelector((editor) => {
		const draft = requireAsset(editor.children, mediaDraftTypeOf(type));
		return elementOffers(draft, REFERENCE_IMAGES_ATTR) ? draft.id : undefined;
	});
	const draftIds = useSlateSelector(
		(editor) => draftIdsOf(editor, kind),
		shallow,
	);
	const pending = useQueueSelector((q) =>
		draftIds.some((id) => q.getJob(id) !== null),
	);

	return (
		<>
			{inputElement}
			<PanelCard
				title="Library"
				action={<AddButton label="Upload media" onClick={openPicker} />}
			>
				<MediaLibraryFilter
					kind={kind}
					onKindChange={setKind}
					query={query}
					onQueryChange={setQuery}
				/>
				{entries.length === 0 && !pending && uploadingHere.length === 0 ? (
					<EmptyLibrary kind={kind} query={query} />
				) : (
					<ThumbnailGrid columns={MEDIA_KINDS[kind].columns}>
						{uploadingTiles(uploadingHere)}
						{draftIds.map((id) => (
							<PendingTile key={id} id={id} kind={kind} />
						))}
						{entries.map((entry) =>
							isFailedMedia(entry) ? (
								<FailedTile key={entry.name} entry={entry} />
							) : (
								<LibraryTile
									key={entry.name}
									item={entry}
									referencesOf={referencesOf}
								/>
							),
						)}
					</ThumbnailGrid>
				)}
			</PanelCard>
		</>
	);
}
