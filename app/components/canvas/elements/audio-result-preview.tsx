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

export function AudioResultPreview() {
	const { element, job, queuedReason, result, error, cancel } =
		useGenerateControls();
	const generating = job?.state === "generating";
	const src = generating ? undefined : result?.audioUrl;
	const status = job && (
		<GenerationStatus job={job} queuedReason={queuedReason} onCancel={cancel} />
	);
	return (
		<Thumbnail fullWidth className="group/tile relative">
			<ThumbnailFace look="muted" className="@container/tile">
				{src ? (
					<>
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
								corner={status}
							/>
						</div>
						<TileCorner position="bottom-right">
							<UploadedBadge />
						</TileCorner>
					</>
				) : (
					<>
						<DitherLoader type={element.type} generating={generating} />
						{error && <ErrorMessage message={error} />}
						{status && <TileCorner>{status}</TileCorner>}
					</>
				)}
			</ThumbnailFace>
		</Thumbnail>
	);
}
