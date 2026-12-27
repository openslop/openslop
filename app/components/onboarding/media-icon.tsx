import { ICON_SIZES } from "@/components/ui/icon-button";
import { CONNECTOR_PRESENTATION } from "@/lib/connectors/presentation";
import type { SetupMedia } from "@/lib/onboarding/media-needs";
import { cn } from "@/lib/utils";
import { ELEMENT_CONFIGS } from "../canvas/elements/element-configs";
import { ElementTypeIcon } from "../canvas/elements/element-type-icon";

/** Text makes the script, which has no card of its own. */
const TEXT_LOOK = {
	colorClass: "text-foreground",
	iconBgClass: "bg-foreground/10",
};

const lookOf = (media: SetupMedia) =>
	media === "text" ? TEXT_LOOK : ELEMENT_CONFIGS[media];

export const mediaLabel = (media: SetupMedia) =>
	CONNECTOR_PRESENTATION[media].label;

export function MediaIcon({
	media,
	size,
}: {
	media: SetupMedia;
	size?: number;
}) {
	const { Icon } = CONNECTOR_PRESENTATION[media];
	return <Icon size={size} className={lookOf(media).colorClass} />;
}

export function MediaTypeIcon({ media }: { media: SetupMedia }) {
	if (media !== "text") return <ElementTypeIcon type={media} />;
	const { Icon } = CONNECTOR_PRESENTATION[media];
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

export function MediaPill({ media }: { media: SetupMedia }) {
	const { Icon, label } = CONNECTOR_PRESENTATION[media];
	const { colorClass, iconBgClass } = lookOf(media);
	return (
		<span
			className={cn(
				"inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-label-xs font-medium text-foreground",
				iconBgClass,
			)}
		>
			<Icon size={ICON_SIZES.sm} className={colorClass} />
			{label}
		</span>
	);
}
