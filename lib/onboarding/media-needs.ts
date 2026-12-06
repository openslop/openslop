import type { ModelGroupKey } from "@/lib/connectors/model-groups";
import { fromKeys } from "@/lib/utils";

/** The model groups a video is made of, in the order setup lists them. */
export const SETUP_MEDIA = [
	"text",
	"images",
	"videos",
	"speech",
	"music",
	"sound",
] as const satisfies readonly ModelGroupKey[];

export type SetupMedia = (typeof SETUP_MEDIA)[number];

/** Required is always on, recommended starts on, optional starts off. */
export const NEED_LEVELS = ["optional", "recommended", "required"] as const;

export type NeedLevel = (typeof NEED_LEVELS)[number];

export const NEED_LABELS: Record<NeedLevel, string> = {
	required: "Required",
	recommended: "Recommended",
	optional: "Optional",
};

export type MediaNeeds = Partial<Record<SetupMedia, NeedLevel>>;

const rank = (level: NeedLevel) => NEED_LEVELS.indexOf(level);

/** Every media at the strongest level any pick asks for, and optional where none does. */
export function mergeNeeds(
	picks: readonly MediaNeeds[],
): Record<SetupMedia, NeedLevel> {
	return fromKeys(SETUP_MEDIA, (media) =>
		picks.reduce<NeedLevel>((strongest, needs) => {
			const level = needs[media];
			return level && rank(level) > rank(strongest) ? level : strongest;
		}, "optional"),
	);
}

/** The person's own switches, over where each level starts. */
export type MediaSwitches = Partial<Record<SetupMedia, boolean>>;

export function isMediaOn(
	level: NeedLevel,
	switched: boolean | undefined,
): boolean {
	if (level === "required") return true;
	return switched ?? level === "recommended";
}

export const activeMedia = (
	needs: Record<SetupMedia, NeedLevel>,
	switches: MediaSwitches,
): SetupMedia[] =>
	SETUP_MEDIA.filter((media) => isMediaOn(needs[media], switches[media]));
