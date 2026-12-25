import type { ReactNode } from "react";
import { Thumbnail, ThumbnailFace } from "@/components/ui/thumbnail";
import { getVolumeGain } from "@/lib/canvas/element-playback";
import type { GenerationJob } from "@/lib/generation/element-generation";
import { cn } from "@/lib/utils";
import { AudioPlayer } from "./audio-player";
import { useGenerateControls } from "./generate-controls-context";
import { GenerationIndicator } from "./generation-indicator";
import { CancelButton, ErrorMessage } from "./generation-overlays";
import { DitherLoader } from "./dither-loader";
import { mediaTint } from "./media-tint";
import { TileCorner } from "./tile-actions";
import { UploadedBadge } from "./uploaded-badge";

function AudioFace({ children }: { children: ReactNode }) {
	return (
		<Thumbnail fullWidth className="group/tile relative">
			<ThumbnailFace look="muted" className="@container/tile">
				{children}
			</ThumbnailFace>
		</Thumbnail>
	);
}

function AudioJob({ job }: { job: GenerationJob }) {
	const { queuedReason, cancel } = useGenerateControls();
	return (
		<>
			<GenerationIndicator job={job} queuedReason={queuedReason} />
			<CancelButton onClick={cancel} />
		</>
	);
}

function AudioResult({ src }: { src: string }) {
	const { element, job } = useGenerateControls();
	return (
		<AudioFace>
			<div
				className={cn(
					"absolute inset-0 timeline-preview-surface",
					mediaTint(element.type),
				)}
			>
				<AudioPlayer
					key={src}
					src={src}
					volume={getVolumeGain(element)}
					layout="stacked"
					corner={job && <AudioJob job={job} />}
				/>
			</div>
			<TileCorner position="bottom-right">
				<UploadedBadge />
			</TileCorner>
		</AudioFace>
	);
}

function AudioPlaceholder() {
	const { element, job, error } = useGenerateControls();
	return (
		<AudioFace>
			<DitherLoader
				type={element.type}
				generating={job?.state === "generating"}
			/>
			{error && <ErrorMessage message={error} />}
			{job && (
				<TileCorner>
					<AudioJob job={job} />
				</TileCorner>
			)}
		</AudioFace>
	);
}

export function AudioResultPreview() {
	const { result, job } = useGenerateControls();
	return result?.audioUrl && job?.state !== "generating" ? (
		<AudioResult src={result.audioUrl} />
	) : (
		<AudioPlaceholder />
	);
}
