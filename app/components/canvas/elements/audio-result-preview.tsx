import { useState } from "react";
import { getVolumeGain } from "@/lib/canvas/element-attributes";
import {
	AUDIO_SAMPLE_COUNT,
	soundwaveMaskStyle,
} from "@/lib/components/soundwave";
import { isGenerationActive } from "@/lib/generation/snapshots";
import { AudioPlayer } from "./audio-player";
import { useElementGeneration } from "./element-generation-context";
import { GenerationIndicator } from "./generation-indicator";
import { CancelButton, ErrorMessage } from "./generation-overlays";
import { PlaceholderBallsLoader } from "./placeholder-balls";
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
	const { status, startedAt, queuedReason, error, cancel } =
		useElementGeneration();
	const [mask] = useState(() =>
		soundwaveMaskStyle(
			Array.from({ length: AUDIO_SAMPLE_COUNT }, () => 20 + Math.random() * 80),
		),
	);
	return (
		<div className="relative h-16 w-full overflow-hidden rounded-lg border border-border bg-muted">
			<div className="absolute inset-0 blur-[6px]" aria-hidden="true">
				<div className="absolute inset-0" style={mask}>
					<PlaceholderBallsLoader generating={status === "generating"} />
				</div>
			</div>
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
	const { result } = useElementGeneration();
	return result?.audioUrl ? (
		<AudioResult src={result.audioUrl} />
	) : (
		<AudioPlaceholder />
	);
}
