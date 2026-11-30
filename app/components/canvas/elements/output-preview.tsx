import { memo } from "react";
import type { ResultKind, VisualKind } from "@/lib/canvas/types";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { AssetTile, type AssetTileProps } from "./asset-tile";
import { useViewLarger } from "./tile-actions";
import { MEDIA_KINDS } from "./media-kinds";
import { AudioResultPreview } from "./audio-result-preview";
import { ErrorMessage } from "./generation-overlays";
import { UploadedBadge } from "./uploaded-badge";
import { useElementGeneration } from "./element-generation-context";

/** An output with its media, which its ⋮ shows larger. */
function ViewableOutputTile({
	costUsd,
	...tile
}: AssetTileProps & {
	previewUrl: string;
	previewKind: VisualKind;
	costUsd: number | undefined;
}) {
	const largeView = useViewLarger({
		src: tile.previewUrl,
		kind: tile.previewKind,
		name: tile.name,
		costUsd,
	});
	return (
		<AssetTile {...tile} menu={largeView.menuItem}>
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
	const { status, startedAt, queuedReason, result, error, cancel } =
		useElementGeneration();
	const url = getPrimaryUrl(result, outputKind);
	const tile = {
		variant: "output",
		name,
		previewKind: outputKind,
		Icon: MEDIA_KINDS[outputKind].Icon,
		status,
		startedAt,
		queuedReason,
		onCancel: cancel,
		badge: <UploadedBadge />,
		fallback: "dither",
		children: error && <ErrorMessage message={error} />,
	} satisfies AssetTileProps;
	return url ? (
		<ViewableOutputTile {...tile} previewUrl={url} costUsd={result?.costUsd} />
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
