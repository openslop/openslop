import { memo } from "react";
import type { ResultKind } from "@/lib/canvas/types";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { AssetTile } from "./asset-tile";
import { MEDIA_KINDS } from "./media-kinds";
import { AudioResultPreview } from "./audio-result-preview";
import { ErrorMessage } from "./generation-overlays";
import { UploadedBadge } from "./uploaded-badge";
import { useElementGeneration } from "./element-generation-context";

function OutputPreviewComponent({
	outputKind,
	name,
}: {
	outputKind: ResultKind;
	name: string;
}) {
	const { status, startedAt, queuedReason, result, error, cancel } =
		useElementGeneration();
	if (outputKind === "audio") return <AudioResultPreview />;
	return (
		<AssetTile
			variant="preview"
			name={name}
			previewUrl={getPrimaryUrl(result, outputKind)}
			previewKind={outputKind}
			costUsd={result?.costUsd}
			Icon={MEDIA_KINDS[outputKind].Icon}
			status={status}
			startedAt={startedAt}
			queuedReason={queuedReason}
			onCancel={cancel}
			badge={<UploadedBadge />}
			fallback="orbs"
		>
			{error && <ErrorMessage message={error} />}
		</AssetTile>
	);
}

export const OutputPreview = memo(OutputPreviewComponent);
