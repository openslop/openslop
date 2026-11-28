import { useState } from "react";
import { isGenerationActive } from "@/lib/generation/snapshots";
import { AudioPlayer } from "../audio-player";
import { useElementGeneration } from "../element-generation-context";
import { getVolumeGain } from "@/lib/canvas/element-attributes";
import type { VisualKind } from "@/lib/canvas/types";
import { MediaWithSkeleton } from "@/lib/components/media-with-skeleton";
import { GenerationIndicator } from "../generation-indicator";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import type {
	ElementPreviewProps,
	GenerationState,
	PlaceholderProps,
	PreviewOverlays,
} from "./status";
import { PlaceholderBallsLoader } from "./placeholder-balls";
import {
	AUDIO_SAMPLE_COUNT,
	soundwaveMaskStyle,
} from "@/lib/components/soundwave";
import {
	ErrorMessage,
	PlaceholderOverlay,
	PreviewChrome,
	ResultOverlay,
} from "./overlays";

export function AudioResult({
	src,
	status,
	startedAt,
	queuedReason,
	topRight,
}: GenerationState &
	PreviewOverlays & {
		src: string;
	}) {
	const volume = getVolumeGain(useElementGeneration().element);
	return (
		<div className="group relative flex w-full min-h-16 flex-col gap-1 overflow-hidden rounded-lg border border-border bg-element-card px-2 py-1.5">
			<div className="flex flex-wrap items-center justify-end gap-1.5 empty:hidden">
				{topRight}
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
				<AudioPlayer key={src} src={src} volume={volume} />
			</div>
		</div>
	);
}

export function AudioPlaceholder({
	topRight,
	...props
}: PlaceholderProps & PreviewOverlays) {
	const [mask] = useState(() =>
		soundwaveMaskStyle(
			Array.from({ length: AUDIO_SAMPLE_COUNT }, () => 20 + Math.random() * 80),
		),
	);

	return (
		<div
			className="group relative h-16 w-full overflow-hidden rounded-lg border border-border bg-muted"
			style={{ "--cancel-offset": "calc(50% - 0.75rem)" }}
		>
			<div className="absolute inset-0 blur-[6px]" aria-hidden="true">
				<div className="absolute inset-0" style={mask}>
					<PlaceholderBallsLoader generating={props.status === "generating"} />
				</div>
			</div>
			<PlaceholderOverlay {...props} />
			<PreviewChrome topRight={topRight} />
		</div>
	);
}

export function MediaPlaceholder({
	topRight,
	...props
}: PlaceholderProps & PreviewOverlays) {
	return (
		<div className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg border">
			<PlaceholderOverlay {...props} />
			<PlaceholderBallsLoader generating={props.status === "generating"} />
			<PreviewChrome topRight={topRight} />
		</div>
	);
}

export function MediaResult({
	result,
	outputKind,
	...state
}: ElementPreviewProps & { outputKind: VisualKind }) {
	const url = getPrimaryUrl(result, outputKind);
	if (!url) return <MediaPlaceholder {...state} />;
	return (
		<MediaPreview key={url} {...state} url={url} outputKind={outputKind} />
	);
}

export function MediaPreview({
	url,
	outputKind,
	status,
	startedAt,
	queuedReason,
	error,
	topRight,
}: GenerationState &
	PreviewOverlays & {
		url: string;
		outputKind: VisualKind;
		error: string | null;
	}) {
	return (
		<div className="group relative w-full aspect-video rounded-lg overflow-hidden border border-border">
			<MediaWithSkeleton
				outputKind={outputKind}
				src={url}
				alt="Generated"
				videoInteractive
				objectFit="contain"
			/>
			{error && <ErrorMessage message={error} />}
			<ResultOverlay
				status={status}
				startedAt={startedAt}
				queuedReason={queuedReason}
			/>
			<PreviewChrome topRight={topRight} />
		</div>
	);
}
