import { ICON_SIZES } from "@/components/ui/icon-button";
import type { ContentType } from "@/lib/canvas/types";
import { modelGroup } from "@/lib/connectors/model-groups";
import type { SetupMedia } from "@/lib/onboarding/media-needs";
import { cn } from "@/lib/utils";
import { ELEMENT_CONFIGS } from "../canvas/elements/element-configs";
import { ElementTypeIcon } from "../canvas/elements/element-type-icon";

/** The canvas element each media makes; text makes the script, which has no card of its own. */
const CONTENT_TYPE: Record<SetupMedia, ContentType | undefined> = {
	text: undefined,
	images: "image",
	videos: "video",
	speech: "speech",
	music: "music",
	sound: "sound",
};

const TEXT_LOOK = {
	colorClass: "text-foreground",
	iconBgClass: "bg-foreground/10",
};

const lookOf = (media: SetupMedia) => {
	const type = CONTENT_TYPE[media];
	return type ? ELEMENT_CONFIGS[type] : TEXT_LOOK;
};

export const mediaLabel = (media: SetupMedia) => modelGroup(media).label;

export function MediaIcon({
	media,
	size,
}: {
	media: SetupMedia;
	size?: number;
}) {
	const { Icon } = modelGroup(media);
	return <Icon size={size} className={lookOf(media).colorClass} />;
}

export function MediaTypeIcon({ media }: { media: SetupMedia }) {
	const type = CONTENT_TYPE[media];
	if (type) return <ElementTypeIcon type={type} />;
	const { Icon } = modelGroup(media);
	return (
		<span
			className={cn(
				"inline-flex size-6 shrink-0 items-center justify-center rounded-md text-foreground",
				TEXT_LOOK.iconBgClass,
			)}
		>
			<Icon size={ICON_SIZES.default} />
		</span>
	);
}

/** A media's type pill: its icon and name in the media's tint. */
export function MediaPill({ media }: { media: SetupMedia }) {
	const { Icon, label } = modelGroup(media);
	const { colorClass, iconBgClass } = lookOf(media);
	return (
		<span
			className={cn(
				"inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-label-xs font-medium",
				iconBgClass,
				colorClass,
			)}
		>
			<Icon size={ICON_SIZES.sm} />
			{label}
		</span>
	);
}
