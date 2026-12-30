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
import {
	errorOf,
	type ElementGeneration,
} from "@/lib/generation/element-generation";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { findMedia } from "@/lib/project/media";
import { useMediaUpload } from "@/lib/project/use-media-upload";
import { useProject } from "@/lib/project/use-project";
import { UploadKindSchema } from "@/lib/upload/upload-files";
import { AssetTile } from "../elements/asset-tile";
import { AudioCard } from "../elements/audio-card";
import { ELEMENT_CONFIGS } from "../elements/element-configs";
import { GenerationIndicator } from "../elements/generation-indicator";
import { CancelButton, ErrorMessage } from "../elements/generation-overlays";
import {
	EmptyLibrary,
	MEDIA_KINDS,
	MediaLibraryFilter,
	type MediaKindFilter,
} from "../elements/media-kinds";
import { uploadingTiles } from "../elements/uploading-tile";
import { PanelCard } from "../panel/panel-card";
import { AddButton } from "@/components/ui/add-button";
import { LibraryTile } from "./library-tile";
import { draftIdsOf } from "./media-panel-context";
import { useQueuedReason } from "../hooks/use-queued-reason";

const showsDraft = (generation: ElementGeneration) =>
	generation.job !== null || errorOf(generation) !== null;

function DraftTile({ id }: { id: string }) {
	const queue = useGenerationQueue();
	const type = useSlateSelector(
		(editor) =>
			getAssets(editor.children).find((asset) => asset.id === id)?.type,
	);
	const generation = useQueueSelector((q) => q.getGeneration(id));
	const queuedReason = useQueuedReason(id);
	if (!type || !isMediaDraftType(type) || !showsDraft(generation)) return null;
	const { job } = generation;
	const error = errorOf(generation);
	const failure = error && <ErrorMessage message={error} />;
	const drafted = draftedType(type);
	const { label, Icon } = ELEMENT_CONFIGS[drafted];
	const cancel = () => queue.cancel(id);
	if (CONTENT_TYPES[drafted].outputKind === "audio")
		return (
			<AudioCard name={label}>
				{job && (
					<>
						<GenerationIndicator job={job} queuedReason={queuedReason} />
						<Skeleton className="h-5 flex-1" />
						<CancelButton onClick={cancel} />
					</>
				)}
				{failure}
			</AudioCard>
		);
	return (
		<AssetTile
			name={label}
			Icon={Icon}
			fallback="icon"
			job={job}
			queuedReason={queuedReason}
			onCancel={cancel}
		>
			{failure}
		</AssetTile>
	);
}

export function MediaLibrary({ type }: { type: MediaContentType }) {
	const { outputKind } = CONTENT_TYPES[type];
	const [kind, setKind] = useState<MediaKindFilter>(outputKind);
	const [shownFor, setShownFor] = useState(outputKind);
	if (shownFor !== outputKind) {
		setShownFor(outputKind);
		setKind(outputKind);
	}
	const [query, setQuery] = useState("");
	const media = useProject((state) => state.media);
	const selectedKind = kind === "all" ? undefined : kind;
	const items = findMedia(
		media,
		selectedKind ? [selectedKind] : UploadKindSchema.options,
		query,
	);
	const { openPicker, uploading, inputElement } = useMediaUpload({
		kinds: UploadKindSchema.options,
		multiple: true,
	});
	const uploadingHere = selectedKind
		? uploading.filter((file) => file.kind === selectedKind)
		: uploading;
	const referencesOf = useSlateSelector((editor) => {
		const draft = requireAsset(editor.children, mediaDraftTypeOf(type));
		return elementOffers(draft, REFERENCE_IMAGES_ATTR) ? draft.id : undefined;
	});
	const draftIds = useSlateSelector(
		(editor) => draftIdsOf(editor, selectedKind),
		shallow,
	);
	const showsDrafts = useQueueSelector((q) =>
		draftIds.some((id) => showsDraft(q.getGeneration(id))),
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
				{items.length === 0 && !showsDrafts && uploadingHere.length === 0 ? (
					<EmptyLibrary kind={kind} query={query} />
				) : (
					<ThumbnailGrid
						columns={selectedKind ? MEDIA_KINDS[selectedKind].columns : 2}
					>
						{uploadingTiles(uploadingHere)}
						{draftIds.map((id) => (
							<DraftTile key={id} id={id} />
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
