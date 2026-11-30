import { memo, useEffect, useEffectEvent } from "react";
import { useSlateStatic } from "slate-react";
import { sceneLabel } from "@/lib/canvas/constants";
import { sceneNumberHolding } from "@/lib/canvas/scenes";
import type { ResultKind, VisualKind } from "@/lib/canvas/types";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import {
	useElementHistory,
	useLoadElementHistory,
} from "../hooks/use-element-history";
import { AssetTile, type AssetTileProps } from "./asset-tile";
import { MediaViewerDetails } from "./media-viewer";
import { useViewLarger } from "./tile-actions";
import { MEDIA_KINDS } from "./media-kinds";
import { AudioResultPreview } from "./audio-result-preview";
import { ErrorMessage } from "./generation-overlays";
import { UploadedBadge } from "./uploaded-badge";
import { useElementGeneration } from "./element-generation-context";

type OutputDetailsProps = { elementId: string; costUsd: number | undefined };

/** Mounts only while the viewer is open, so no tile watches the history it shows. */
function OutputDetails({ elementId, costUsd }: OutputDetailsProps) {
	const loadHistory = useEffectEvent(useLoadElementHistory());
	useEffect(() => loadHistory(elementId), [elementId]);
	const { versions, activeIndex } = useElementHistory(elementId);
	const sceneNumber = sceneNumberHolding(useSlateStatic().children, elementId);
	return (
		<MediaViewerDetails
			context={sceneNumber === undefined ? undefined : sceneLabel(sceneNumber)}
			createdAt={versions[activeIndex]?.createdAt}
			costUsd={costUsd}
		/>
	);
}

/** An output with its media, which its ⋮ shows larger. */
function ViewableOutputTile({
	elementId,
	costUsd,
	...tile
}: AssetTileProps &
	OutputDetailsProps & { previewUrl: string; previewKind: VisualKind }) {
	const largeView = useViewLarger({
		src: tile.previewUrl,
		kind: tile.previewKind,
		name: tile.name,
		details: <OutputDetails elementId={elementId} costUsd={costUsd} />,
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
	const { element, status, startedAt, queuedReason, result, error, cancel } =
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
		<ViewableOutputTile
			{...tile}
			previewUrl={url}
			elementId={element.id}
			costUsd={result?.costUsd}
		/>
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
