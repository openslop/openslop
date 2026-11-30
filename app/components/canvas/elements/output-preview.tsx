import { memo, useEffect, useEffectEvent } from "react";
import { Node } from "slate";
import { useSlateStatic } from "slate-react";
import { sceneLabel } from "@/lib/canvas/constants";
import { findBlockById } from "@/lib/canvas/editor-ops";
import { isScene, sceneNumberOf } from "@/lib/canvas/scenes";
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

/** Mounts only while the viewer is open, so no tile watches the history it shows. */
function OutputDetails() {
	const editor = useSlateStatic();
	const { element, result } = useElementGeneration();
	const loadHistory = useEffectEvent(useLoadElementHistory());
	useEffect(() => loadHistory(element.id), [element.id]);
	const { versions, activeIndex } = useElementHistory(element.id);
	const entry = findBlockById(editor, element.id);
	const parent = entry && Node.parent(editor, entry[1]);
	return (
		<MediaViewerDetails
			context={
				isScene(parent)
					? sceneLabel(sceneNumberOf(editor.children, parent.id))
					: undefined
			}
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
