"use client";

import { useState } from "react";
import { Check } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageWithShimmer } from "@/lib/components/image-with-shimmer";
import { useMediaSettled } from "@/lib/components/use-media-settled";
import { SETUP_MEDIA } from "@/lib/onboarding/media-needs";
import {
	VIDEO_TYPES,
	videoTypesFor,
	type VideoType,
} from "@/lib/onboarding/video-types";
import { isVideoThumbnailUrl } from "@/lib/project/thumbnail";
import { cn } from "@/lib/utils";
import { AnswerStack, FloatingCard } from "./answer-card";
import { MediaIcon, mediaLabel } from "./media-icon";
import { StepFrame, type StepNav } from "./step-frame";

export function MakeStep({
	nav,
	picked,
	onToggle,
}: {
	nav: StepNav;
	picked: string[];
	onToggle: (id: string) => void;
}) {
	return (
		<StepFrame
			nav={nav}
			wide
			title="What will you make?"
			subtitle="So we can set you up with the right models."
			canContinue={picked.length > 0}
			panel={<PickedTypes picked={picked} />}
		>
			<div className="scrollbar-hidden max-h-[55dvh] overflow-y-auto overscroll-contain pb-16 mask-b-from-75% sm:max-h-108">
				<div className="columns-1 gap-1.5 min-[360px]:columns-2 sm:columns-3">
					{VIDEO_TYPES.map((type) => {
						const state: TileState = picked.includes(type.id)
							? "selected"
							: picked.length > 0
								? "dimmed"
								: "idle";
						return (
							<VideoTypeTile
								key={type.id}
								type={type}
								state={state}
								onToggle={() => onToggle(type.id)}
							/>
						);
					})}
				</div>
			</div>
		</StepFrame>
	);
}

type TileState = "idle" | "selected" | "dimmed";

const OVERLAY_MOTION =
	"duration-(--duration-faster) ease-(--ease-productive) motion-reduce:transition-none";

const REVEAL_MOTION =
	"duration-(--duration-fast) ease-(--ease-productive) motion-reduce:transition-none";

function VideoTypeTile({
	type: { label, example, Icon, media, orientation },
	state,
	onToggle,
}: {
	type: VideoType;
	state: TileState;
	onToggle: () => void;
}) {
	const selected = state === "selected";
	return (
		<button
			type="button"
			aria-pressed={selected}
			onClick={onToggle}
			className={cn(
				"group relative mb-1.5 block w-full break-inside-avoid overflow-hidden rounded-xl bg-surface-recessed text-left transition-opacity focus-ring",
				OVERLAY_MOTION,
				selected &&
					"composer-outline shadow-elevation-1 ring-2 ring-on-media-foreground/85 ring-inset",
				state === "dimmed" &&
					"opacity-75 hover:opacity-100 focus-visible:opacity-100",
				orientation === "portrait" ? "aspect-2/3" : "aspect-4/3",
			)}
		>
			<TileMedia src={media} />
			<span className="pointer-events-none absolute inset-0 flex flex-col justify-end">
				<span className="flex flex-col bg-linear-to-t from-on-media/80 to-transparent p-2.5 pt-6 sm:p-3 sm:pt-7">
					<span className="flex items-center gap-1.5 text-label leading-4 font-medium text-on-media-foreground sm:text-body">
						<Icon size={14} className="shrink-0" />
						<span className="truncate">{label}</span>
					</span>
					<span
						className={cn(
							"grid grid-rows-[0fr] transition-[grid-template-rows] group-hover:grid-rows-[1fr] group-focus-visible:grid-rows-[1fr]",
							REVEAL_MOTION,
						)}
					>
						<span className="min-h-0">
							<span
								className={cn(
									"line-clamp-2 pt-1 font-body text-label-xs leading-4 text-on-media-foreground/80 opacity-0 blur-xs transition-[opacity,filter] group-hover:opacity-100 group-hover:blur-none group-hover:delay-100 group-focus-visible:opacity-100 group-focus-visible:blur-none group-focus-visible:delay-100 motion-reduce:blur-none",
									REVEAL_MOTION,
								)}
							>
								{example}
							</span>
						</span>
					</span>
					{selected && (
						<span
							aria-hidden
							className="mt-2 flex h-7 w-full items-center justify-center gap-1 rounded-lg bg-generate text-label font-medium text-generate-foreground"
						>
							<Check size={12} />
							Selected
						</span>
					)}
				</span>
			</span>
			{selected && (
				<span
					aria-hidden
					className="pointer-events-none absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-generate text-generate-foreground shadow-elevation-1 ring-2 ring-on-media-foreground/80 sm:top-2.5 sm:right-2.5"
				>
					<Check size={12} />
				</span>
			)}
		</button>
	);
}

const TILE_MEDIA_CLASS =
	"absolute inset-0 size-full object-cover transition-transform duration-(--duration-fast) ease-(--ease-productive) group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100";

/** A clip loops muted; a still stands in until the clip exists. */
function TileMedia({
	src,
	className = TILE_MEDIA_CLASS,
	sizes = "(min-width: 640px) 216px, (min-width: 360px) 50vw, 100vw",
}: {
	src: string;
	className?: string;
	sizes?: string;
}) {
	const [video, setVideo] = useState<HTMLVideoElement | null>(null);
	const settled = useMediaSettled(video);
	if (isVideoThumbnailUrl(src))
		return (
			<>
				<video
					ref={setVideo}
					src={src}
					autoPlay
					muted
					loop
					playsInline
					className={className}
				/>
				{!settled && (
					<Skeleton className="absolute inset-0 rounded-none" aria-hidden />
				)}
			</>
		);
	return (
		<ImageWithShimmer
			src={src}
			alt=""
			fill
			sizes={sizes}
			className={className}
		/>
	);
}

function PickedTypes({ picked }: { picked: string[] }) {
	const types = videoTypesFor(picked);
	if (types.length === 0) return null;
	return (
		<div className="max-h-[calc(100dvh-4rem)] w-full max-w-92 overflow-y-auto overscroll-contain p-1">
			<AnswerStack>
				{types.map(({ id, label, example, Icon, media, needs }) => (
					<FloatingCard key={id} className="items-stretch gap-2">
						<div className="relative min-h-14 w-22 shrink-0 overflow-hidden rounded-sm bg-surface-recessed">
							<TileMedia
								src={media}
								sizes="88px"
								className="absolute inset-0 size-full object-cover"
							/>
							<span className="absolute top-1 left-1 flex size-5 items-center justify-center rounded-md bg-element-card text-foreground shadow-elevation-1">
								<Icon size={12} />
							</span>
						</div>
						<div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 py-0.5">
							<div className="flex items-center justify-between gap-2">
								<p className="truncate text-label font-medium text-foreground">
									{label}
								</p>
								<span className="flex shrink-0 items-center gap-1 text-muted-foreground">
									{SETUP_MEDIA.filter(
										(media) => needs[media] === "required",
									).map((media) => (
										<span key={media} title={mediaLabel(media)}>
											<MediaIcon media={media} size={12} />
										</span>
									))}
								</span>
							</div>
							<p className="line-clamp-2 font-body text-label-xs leading-4 text-muted-foreground">
								{example}
							</p>
						</div>
					</FloatingCard>
				))}
			</AnswerStack>
		</div>
	);
}
