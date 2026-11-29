import { memo } from "react";
import type { ResultKind, VisualKind } from "@/lib/canvas/types";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { AssetTile } from "./asset-tile";
import { useViewLarger } from "./tile-actions";
import { MEDIA_KINDS } from "./media-kinds";
import { AudioResultPreview } from "./audio-result-preview";
import { ErrorMessage } from "./generation-overlays";
import { UploadedBadge } from "./uploaded-badge";
import { useElementGeneration } from "./element-generation-context";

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
	const largeView = useViewLarger({
		src: url,
		kind: outputKind,
		name,
		costUsd: result?.costUsd,
	});
	return (
		<AssetTile
			variant="output"
			name={name}
			previewUrl={url}
			previewKind={outputKind}
			Icon={MEDIA_KINDS[outputKind].Icon}
			status={status}
			startedAt={startedAt}
			queuedReason={queuedReason}
			onCancel={cancel}
			badge={<UploadedBadge />}
			menu={largeView.menuItem}
			fallback="orbs"
		>
			{error && <ErrorMessage message={error} />}
			{largeView.dialog}
		</AssetTile>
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
