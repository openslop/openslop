import { getVolumeGain } from "@/lib/canvas/element-playback";
import { isGenerationActive } from "@/lib/generation/element-generation";
import { AudioPlayer } from "./audio-player";
import { useElementGeneration } from "./element-generation-context";
import { GenerationIndicator } from "./generation-indicator";
import { CancelButton, ErrorMessage } from "./generation-overlays";
import { DitherLoader } from "./dither-loader";
import { TileCorner } from "./tile-actions";
import { UploadedBadge } from "./uploaded-badge";

function AudioResult({ src }: { src: string }) {
	const { element, run, queuedReason } = useElementGeneration();
	return (
		<div className="flex w-full min-h-16 flex-col gap-1 overflow-hidden rounded-lg border border-border bg-element-card px-2 py-1.5">
			<div className="flex flex-wrap items-center justify-end gap-1.5 empty:hidden">
				<UploadedBadge />
			</div>
			<div className="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1.5">
				{isGenerationActive(run) && (
					<GenerationIndicator
						run={run}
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
	const { element, run, queuedReason, error, cancel } = useElementGeneration();
	return (
		<div className="relative h-16 w-full overflow-hidden rounded-lg border border-border">
			<DitherLoader
				type={element.type}
				generating={run.state === "generating"}
			/>
			{error && <ErrorMessage message={error} />}
			{isGenerationActive(run) && (
				<TileCorner>
					<GenerationIndicator run={run} queuedReason={queuedReason} />
					<CancelButton onClick={cancel} />
				</TileCorner>
			)}
		</div>
	);
}

export function AudioResultPreview() {
	const { result, run } = useElementGeneration();
	return result?.audioUrl && run.state !== "generating" ? (
		<AudioResult src={result.audioUrl} />
	) : (
		<AudioPlaceholder />
	);
}
