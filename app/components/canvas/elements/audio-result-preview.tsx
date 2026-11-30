import { getVolumeGain } from "@/lib/canvas/element-attributes";
import { isGenerationActive } from "@/lib/generation/snapshots";
import { AudioPlayer } from "./audio-player";
import { useElementGeneration } from "./element-generation-context";
import { GenerationIndicator } from "./generation-indicator";
import { CancelButton, ErrorMessage } from "./generation-overlays";
import { DitherLoader } from "./dither-loader";
import { TileCorner } from "./tile-actions";
import { UploadedBadge } from "./uploaded-badge";

function AudioResult({ src }: { src: string }) {
	const { element, status, startedAt, queuedReason } = useElementGeneration();
	return (
		<div className="flex w-full min-h-16 flex-col gap-1 overflow-hidden rounded-lg border border-border bg-element-card px-2 py-1.5">
			<div className="flex flex-wrap items-center justify-end gap-1.5 empty:hidden">
				<UploadedBadge />
			</div>
			<div className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1.5">
				{isGenerationActive(status) && (
					<GenerationIndicator
						status={status}
						startedAt={startedAt}
						queuedReason={queuedReason}
						className="shrink-0"
					/>
				)}
				<AudioPlayer key={src} src={src} volume={getVolumeGain(element)} />
			</div>
		</div>
	);
}

function AudioPlaceholder() {
	const { element, status, startedAt, queuedReason, error, cancel } =
		useElementGeneration();
	return (
		<div className="relative h-16 w-full overflow-hidden rounded-lg border border-border">
			<DitherLoader type={element.type} generating={status === "generating"} />
			{error && <ErrorMessage message={error} />}
			{isGenerationActive(status) && (
				<TileCorner>
					<GenerationIndicator
						status={status}
						startedAt={startedAt}
						queuedReason={queuedReason}
					/>
					<CancelButton onClick={cancel} />
				</TileCorner>
			)}
		</div>
	);
}

export function AudioResultPreview() {
	const { result, status } = useElementGeneration();
	return result?.audioUrl && status !== "generating" ? (
		<AudioResult src={result.audioUrl} />
	) : (
		<AudioPlaceholder />
	);
}
