import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Check } from "@/components/ui/icon";
import { SETUP_MEDIA } from "@/lib/onboarding/media-needs";
import {
	VIDEO_TYPES,
	videoTypesFor,
	type VideoType,
} from "@/lib/onboarding/video-types";
import { isVideoThumbnailUrl } from "@/lib/project/thumbnail";
import { cn } from "@/lib/utils";
import { AnswerCard, AnswerStack } from "./answer-card";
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
			subtitle="Pick any. We'll set you up with the right models."
			canContinue={picked.length > 0}
			panel={<PickedTypes picked={picked} />}
		>
			<div className="scrollbar-hidden max-h-108 overflow-y-auto overscroll-contain pb-16 mask-b-from-75%">
				<div className="columns-2 gap-1.5 sm:columns-3 xl:columns-4">
					{VIDEO_TYPES.map((type) => (
						<VideoTypeTile
							key={type.id}
							type={type}
							selected={picked.includes(type.id)}
							onToggle={() => onToggle(type.id)}
						/>
					))}
				</div>
			</div>
		</StepFrame>
	);
}

function VideoTypeTile({
	type: { label, Icon, media, orientation },
	selected,
	onToggle,
}: {
	type: VideoType;
	selected: boolean;
	onToggle: () => void;
}) {
	return (
		<button
			type="button"
			aria-pressed={selected}
			onClick={onToggle}
			className={cn(
				"group relative mb-1.5 block w-full break-inside-avoid overflow-hidden rounded-md bg-surface-recessed focus-ring",
				orientation === "portrait" ? "aspect-9/16" : "aspect-video",
			)}
		>
			<TileMedia src={media} />
			<Badge variant="onMedia" className="absolute bottom-1.5 left-1.5">
				<Icon />
				{label}
			</Badge>
			{selected && (
				<>
					<span className="absolute inset-0 rounded-md ring-2 ring-accent ring-inset" />
					<span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-accent text-accent-foreground">
						<Check size={12} />
					</span>
				</>
			)}
		</button>
	);
}

const TILE_MEDIA_CLASS =
	"absolute inset-0 size-full object-cover transition-transform duration-(--duration-fast) group-hover:scale-105 motion-reduce:transition-none";

/** A clip loops muted; a still stands in until the clip exists. */
function TileMedia({ src }: { src: string }) {
	if (isVideoThumbnailUrl(src))
		return (
			<video
				src={src}
				autoPlay
				muted
				loop
				playsInline
				className={TILE_MEDIA_CLASS}
			/>
		);
	return (
		<Image src={src} alt="" fill sizes="160px" className={TILE_MEDIA_CLASS} />
	);
}

function PickedTypes({ picked }: { picked: string[] }) {
	return (
		<AnswerStack>
			{videoTypesFor(picked)
				.slice(-3)
				.map(({ id, label, media, needs }) => (
					<AnswerCard
						key={id}
						title={label}
						lead={
							<Image
								src={media}
								alt=""
								width={72}
								height={40}
								className="h-10 w-18 shrink-0 rounded-sm object-cover"
							/>
						}
					>
						<span className="flex flex-wrap gap-x-2.5">
							{SETUP_MEDIA.filter((media) => needs[media] === "required").map(
								(media) => (
									<span key={media} className="flex items-center gap-1">
										<MediaIcon media={media} size={12} />
										{mediaLabel(media)}
									</span>
								),
							)}
						</span>
					</AnswerCard>
				))}
		</AnswerStack>
	);
}
