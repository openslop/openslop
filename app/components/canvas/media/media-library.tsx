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
import { errorOf } from "@/lib/generation/element-generation";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { findMedia } from "@/lib/project/media";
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

/** A draft's run in the Library: queued or generating, or the error it failed with until deleted. */
function DraftTile({ id, kind }: { id: string; kind: UploadKind }) {
	const queue = useGenerationQueue();
	const type = useSlateSelector(
		(editor) =>
			getAssets(editor.children).find((asset) => asset.id === id)?.type,
	);
	const job = useGenerationJob(id);
	const error = useQueueSelector((q) => errorOf(q.getGeneration(id)));
	const queuedReason = useQueuedReason(id);
	if (!type || !isMediaDraftType(type) || !(job || error)) return null;
	const { label, Icon } = ELEMENT_CONFIGS[draftedType(type)];
	const failure = error && <ErrorMessage message={error} />;
	const onDelete = error ? () => queue.discard(id) : undefined;
	if (kind === "audio")
		return (
			<AudioCard name={label} onDelete={onDelete}>
				{job ? (
					<>
						<GenerationIndicator job={job} queuedReason={queuedReason} />
						<Skeleton className="h-5 flex-1 rounded-md" />
					</>
				) : (
					failure
				)}
			</AudioCard>
		);
	return (
		<AssetTile
			name={label}
			Icon={Icon}
			fallback="icon"
			job={job}
			queuedReason={queuedReason}
			onDelete={onDelete}
		>
			{failure}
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
	const items = findMedia(media, kind, query);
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
	const hasDraftTiles = useQueueSelector((q) =>
		draftIds.some((id) => {
			const generation = q.getGeneration(id);
			return generation.job !== null || errorOf(generation) !== null;
		}),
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
				{items.length === 0 && !hasDraftTiles && uploadingHere.length === 0 ? (
					<EmptyLibrary kind={kind} query={query} />
				) : (
					<ThumbnailGrid columns={MEDIA_KINDS[kind].columns}>
						{uploadingTiles(uploadingHere)}
						{draftIds.map((id) => (
							<DraftTile key={id} id={id} kind={kind} />
						))}
						{items.map((item) => (
							<LibraryTile
								key={item.name}
								item={item}
								referencesOf={referencesOf}
							/>
						))}
					</ThumbnailGrid>
				)}
			</PanelCard>
		</>
	);
}
