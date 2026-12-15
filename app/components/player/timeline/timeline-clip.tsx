import { useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { catchError } from "next/error";
import Image from "next/image";
import { Captions, type IconComponent } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { useMediaSettled } from "@/lib/components/use-media-settled";
import { ELEMENT_CONFIGS } from "@/app/components/canvas/elements/element-configs";
import { sceneLabel } from "@/lib/canvas/constants";
import type { ResultKind } from "@/lib/canvas/types";
import { LOOP_FACES } from "@/lib/connectors/attributes/common";
import { truncateMiddle } from "@/lib/format";
import { lineText } from "@/lib/captions/caption-layout";
import { DitherLoader } from "@/app/components/canvas/elements/dither-loader";
import { GenerationIndicator } from "@/app/components/canvas/elements/generation-indicator";
import { useGenerationJob } from "@/app/components/canvas/hooks/use-generation-job";
import { useQueuedReason } from "@/app/components/canvas/hooks/use-queued-reason";
import type { GenerationJob } from "@/lib/generation/element-generation";
import { mediaUrlAt } from "@/lib/render/clip-trim";
import { formatTimeRange } from "@/lib/render/timestamps";
import type { ResolvedElement, Trim } from "@/lib/render/types";
import { cn } from "@/lib/utils";
import type {
	CaptionClip,
	TimelineClip as TimelineClipData,
} from "./timeline-rows";

const HEADER_ICON_SIZE = 9;
const PX_PER_CHAR = 6;
const MIN_CHARS = 4;

const FRAME =
	"relative flex h-full w-full flex-col overflow-hidden rounded-sm border transition-[border-color] duration-(--duration-faster) ease-productive motion-reduce:transition-none";
const borderClass = (selected: boolean) =>
	selected
		? "border-current/60"
		: "border-border group-hover/clip:border-current/40";

const fit = (text: string, width: number) =>
	truncateMiddle(text, Math.max(MIN_CHARS, Math.floor(width / PX_PER_CHAR)));

function Preview({
	width,
	loading = false,
	children,
}: {
	width?: number;
	loading?: boolean;
	children: ReactNode;
}) {
	return (
		<div
			className={cn(
				"min-w-0 p-0.5",
				width === undefined ? "flex-1" : "flex-none",
			)}
			style={width === undefined ? undefined : { width }}
		>
			<div className="relative h-full overflow-hidden rounded-xs timeline-preview-surface">
				{children}
				{loading ? <Skeleton className="absolute inset-0" aria-hidden /> : null}
			</div>
		</div>
	);
}

function FootagePreview({
	outputKind,
	src,
	width,
}: {
	outputKind: ResultKind;
	src: string;
	width?: number;
}) {
	const [media, setMedia] = useState<
		HTMLImageElement | HTMLVideoElement | null
	>(null);
	const settled = useMediaSettled(media);
	return (
		<Preview width={width} loading={!settled}>
			<div className="relative aspect-square h-full overflow-hidden">
				{outputKind === "image" ? (
					<Image
						ref={setMedia}
						src={src}
						alt=""
						fill
						unoptimized
						className="object-cover"
					/>
				) : (
					<video
						ref={setMedia}
						src={src}
						className="pointer-events-none h-full w-full object-cover"
					/>
				)}
			</div>
		</Preview>
	);
}

// Audio decodes in the browser only.
const ClipWaveform = dynamic(
	() => import("./clip-waveform").then((module) => module.ClipWaveform),
	{
		ssr: false,
		loading: () => <Skeleton className="absolute inset-0" aria-hidden />,
	},
);

const FlatLineOnFailedDecode = catchError(() => (
	<div className="flex h-full items-center">
		<div className="h-px w-full bg-current opacity-40" />
	</div>
));

function WaveformPreview({
	src,
	width,
	offset,
}: {
	src: string;
	width: number;
	offset: number;
}) {
	return (
		<Preview>
			<FlatLineOnFailedDecode key={src}>
				<ClipWaveform src={src} width={width} offset={offset} />
			</FlatLineOnFailedDecode>
		</Preview>
	);
}

/** A wash over the clip's own colour, so selection shifts it rather than replacing it. */
function SelectedWash() {
	return (
		<span aria-hidden="true" className="absolute inset-0 bg-timeline-active" />
	);
}

function CornerChip({ children }: { children: ReactNode }) {
	return (
		<span className="absolute bottom-0.5 left-0.5 flex h-3.5 max-w-full items-center rounded-tr-xs rounded-bl-xs bg-on-media/65 px-1 font-numeric text-badge-xs text-on-media-foreground">
			{children}
		</span>
	);
}

function ClipHeader({
	icon: Icon,
	label,
	width,
}: {
	icon: IconComponent;
	label: string;
	width: number;
}) {
	return (
		<span className="relative z-10 flex h-3.5 shrink-0 items-center gap-1 px-1">
			<Icon size={HEADER_ICON_SIZE} />
			<span dir="auto" className="truncate text-badge-xs text-foreground">
				{fit(label, width)}
			</span>
		</span>
	);
}

function ClipFrame({
	label,
	colorClass,
	selected,
	className,
	children,
}: {
	label: string;
	colorClass: string;
	selected: boolean;
	className: string;
	children: ReactNode;
}) {
	return (
		<div
			role="img"
			aria-label={label}
			className={cn(FRAME, className, colorClass, borderClass(selected))}
		>
			{children}
			{selected ? <SelectedWash /> : null}
		</div>
	);
}

/** A clip's edge alone, for drawing over the clips it overlaps. */
export function ClipOutline({
	element,
	selected,
}: {
	element: ResolvedElement;
	selected: boolean;
}) {
	return (
		<span
			className={cn(
				"absolute inset-0 rounded-sm border",
				ELEMENT_CONFIGS[element.type].colorClass,
				borderClass(selected),
			)}
		/>
	);
}

function ClipPreview({
	element,
	regenerating,
	pxPerSec,
	trim,
}: {
	element: ResolvedElement;
	regenerating: boolean;
	pxPerSec: number;
	trim: Trim;
}) {
	const { layer, outputKind } = ELEMENT_CONFIGS[element.type];
	if (regenerating)
		return (
			<Preview>
				<DitherLoader type={element.type} generating />
			</Preview>
		);
	if (layer === "audio")
		return (
			<WaveformPreview
				src={element.url}
				width={element.mediaDurationSec * pxPerSec}
				offset={trim.trimStartSec * pxPerSec}
			/>
		);
	return (
		<FootagePreview
			outputKind={outputKind}
			src={mediaUrlAt(element.url, element.trimStartSec)}
		/>
	);
}

const JOB_LABELS: Record<GenerationJob["state"], string> = {
	queued: "queued",
	generating: "regenerating",
};

export function TimelineClip({
	clip,
	width,
	label,
	selected,
	sceneNumber,
	pxPerSec,
	trim,
}: {
	clip: TimelineClipData;
	width: number;
	label: string;
	selected: boolean;
	/** Set on foreground clips, which are the scenes of the video. */
	sceneNumber?: number;
	pxPerSec: number;
	/** The trim drawn, which leads the element's own while a trim is dragged. */
	trim: Trim;
}) {
	const { element } = clip;
	const config = ELEMENT_CONFIGS[element.type];
	const range = formatTimeRange(clip.start, clip.duration);
	const job = useGenerationJob(element.id);
	const queuedReason = useQueuedReason(element.id);
	const regenerating = job?.state === "generating";
	const accessibleLabel = [
		sceneNumber && sceneLabel(sceneNumber),
		config.label,
		element.captions && "captioned",
		job && JOB_LABELS[job.state],
		range,
	]
		.filter(Boolean)
		.join(", ");

	return (
		<ClipFrame
			label={accessibleLabel}
			colorClass={config.colorClass}
			selected={selected}
			className="timeline-clip-surface"
		>
			<ClipHeader
				icon={config.Icon}
				label={label || config.label}
				width={width}
			/>
			<div className="flex min-h-0 flex-1">
				<ClipPreview
					element={element}
					regenerating={regenerating}
					pxPerSec={pxPerSec}
					trim={trim}
				/>
			</div>
			{job ? (
				<GenerationIndicator
					job={job}
					queuedReason={queuedReason}
					size="sm"
					className="absolute top-0.5 right-0.5 z-10"
				/>
			) : null}
			{sceneNumber ? (
				<CornerChip>
					<span className="truncate">
						{fit(sceneLabel(sceneNumber), width)}
					</span>
				</CornerChip>
			) : null}
		</ClipFrame>
	);
}

/** Where a scene runs on past its video, drawn apart from the clip and never trimmed. */
export function TimelineExtension({
	element,
	start,
	duration,
	clipWidth,
	width,
	selected,
}: {
	element: ResolvedElement;
	start: number;
	duration: number;
	/** How wide the footage before it is drawn, so loop passes match it. */
	clipWidth: number;
	width: number;
	selected: boolean;
}) {
	const { url, loop, trimStartSec, trimDurationSec } = element;
	const config = ELEMENT_CONFIGS[element.type];
	const face = LOOP_FACES[loop ? "on" : "off"];
	return (
		<ClipFrame
			label={`${face.label}, ${formatTimeRange(start, duration)}`}
			colorClass={config.colorClass}
			selected={selected}
			className="timeline-preview-surface border-dashed"
		>
			<ClipHeader icon={face.icon} label={face.label} width={width} />
			<div className="flex min-h-0 flex-1 opacity-60">
				{loop ? (
					Array.from({ length: Math.ceil(width / clipWidth) }, (_, i) => (
						<FootagePreview
							key={i}
							width={clipWidth}
							outputKind={config.outputKind}
							src={mediaUrlAt(url, trimStartSec)}
						/>
					))
				) : (
					<FootagePreview
						outputKind={config.outputKind}
						src={mediaUrlAt(url, trimStartSec + trimDurationSec)}
					/>
				)}
			</div>
		</ClipFrame>
	);
}

export function TimelineCaptionClip({
	clip,
	width,
	selected,
}: {
	clip: CaptionClip;
	width: number;
	selected: boolean;
}) {
	const text = lineText(clip.line);
	return (
		<ClipFrame
			label={`Caption, ${formatTimeRange(clip.start, clip.duration)}: ${text}`}
			colorClass={ELEMENT_CONFIGS[clip.element.type].colorClass}
			selected={selected}
			className="timeline-clip-surface justify-center"
		>
			<ClipHeader icon={Captions} label={text} width={width} />
		</ClipFrame>
	);
}
