import type { ReactNode } from "react";
import { Thumbnail, ThumbnailFace } from "@/components/ui/thumbnail";
import { getVolumeGain } from "@/lib/canvas/element-playback";
import { cn } from "@/lib/utils";
import { AudioPlayer } from "./audio-player";
import { useGenerateControls } from "./generate-controls-context";
import { ErrorMessage } from "./generation-overlays";
import { GenerationStatus } from "./generation-status";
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

function AudioResult({ src }: { src: string }) {
	const { element, job, queuedReason, cancel } = useGenerateControls();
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
					corner={
						job && (
							<GenerationStatus
								job={job}
								queuedReason={queuedReason}
								onCancel={cancel}
							/>
						)
					}
				/>
			</div>
			<TileCorner position="bottom-right">
				<UploadedBadge />
			</TileCorner>
		</AudioFace>
	);
}

function AudioPlaceholder() {
	const { element, job, queuedReason, error, cancel } = useGenerateControls();
	return (
		<AudioFace>
			<DitherLoader
				type={element.type}
				generating={job?.state === "generating"}
			/>
			{error && <ErrorMessage message={error} />}
			{job && (
				<TileCorner>
					<GenerationStatus
						job={job}
						queuedReason={queuedReason}
						onCancel={cancel}
					/>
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
