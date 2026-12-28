import { memo, useEffect } from "react";
import type { ResultKind, VisualKind } from "@/lib/canvas/types";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { useElementHistoryStore } from "@/lib/generation/generation-queue-provider";
import { useElementHistory } from "../hooks/use-element-history";
import { AssetTile, type AssetTileProps } from "./asset-tile";
import { MediaViewerDetails } from "./media-viewer";
import { TileActionItem, useViewLarger } from "./tile-actions";
import { MEDIA_KINDS } from "./media-kinds";
import { AudioResultPreview } from "./audio-result-preview";
import { ErrorMessage } from "./generation-overlays";
import { UploadedBadge } from "./uploaded-badge";
import { useGenerateControls } from "./generate-controls-context";

/** Mounts only while the viewer is open, so no tile watches the history it shows. */
function OutputDetails() {
	const { element, result } = useGenerateControls();
	const { load: loadHistory } = useElementHistoryStore();
	useEffect(() => loadHistory(element.id), [element.id, loadHistory]);
	const { versions, activeIndex } = useElementHistory(element.id);
	return (
		<MediaViewerDetails
			createdAt={versions[activeIndex]?.createdAt}
			costUsd={result?.costUsd}
		/>
	);
}

/** An output with its media, which its ⋮ shows larger. */
function ViewableOutputTile(
	tile: AssetTileProps & { previewUrl: string; previewKind: VisualKind },
) {
	const largeView = useViewLarger({
		src: tile.previewUrl,
		kind: tile.previewKind,
		name: tile.name,
		details: <OutputDetails />,
	});
	return (
		<AssetTile {...tile} menu={<TileActionItem {...largeView.action} />}>
			{tile.children}
			{largeView.dialog}
		</AssetTile>
	);
}

function VisualOutputPreview({
	outputKind,
	name,
}: {
	outputKind: VisualKind;
	name: string;
}) {
	const { job, queuedReason, result, error, cancel } = useGenerateControls();
	const url = getPrimaryUrl(result, outputKind);
	const tile = {
		variant: "output",
		name,
		previewKind: outputKind,
		Icon: MEDIA_KINDS[outputKind].Icon,
		job,
		queuedReason,
		onCancel: cancel,
		badge: <UploadedBadge />,
		fallback: "dither",
		children: error && <ErrorMessage message={error} />,
	} satisfies AssetTileProps;
	return url ? (
		<ViewableOutputTile {...tile} previewUrl={url} />
	) : (
		<AssetTile {...tile} />
	);
}

function OutputPreviewComponent({
	outputKind,
	name,
}: {
	outputKind: ResultKind;
	name: string;
}) {
	return outputKind === "audio" ? (
		<AudioResultPreview />
	) : (
		<VisualOutputPreview outputKind={outputKind} name={name} />
	);
}

export const OutputPreview = memo(OutputPreviewComponent);
