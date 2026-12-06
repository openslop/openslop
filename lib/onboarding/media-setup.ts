import uniq from "lodash/uniq";
import type { BYOKProvider } from "@/lib/connectors/provider-catalog";
import { fromKeys } from "@/lib/utils";
import {
	activeMedia,
	mergeNeeds,
	SETUP_MEDIA,
	type MediaSwitches,
	type NeedLevel,
	type SetupMedia,
} from "./media-needs";
import { defaultModel, type OwnKeyModel } from "./model-choice";
import { videoTypesFor } from "./video-types";

/** Someone who skips picking is set up as if just exploring. */
export const UNDECIDED = "exploring";

export type MediaSetup = {
	needs: Record<SetupMedia, NeedLevel>;
	active: SetupMedia[];
	choices: Record<SetupMedia, OwnKeyModel>;
	/** The providers the active media need keys for. */
	providers: BYOKProvider[];
};

/** The setup a person's picks ask for, their own switches and models over the defaults. */
export function mediaSetup({
	videoTypes,
	switches,
	picks,
	connected,
}: {
	videoTypes: string[];
	switches: MediaSwitches;
	picks: Partial<Record<SetupMedia, OwnKeyModel>>;
	connected: BYOKProvider[];
}): MediaSetup {
	const picked = videoTypesFor(videoTypes);
	const needs = mergeNeeds(
		(picked.length > 0 ? picked : videoTypesFor([UNDECIDED])).map(
			(type) => type.needs,
		),
	);
	const active = activeMedia(needs, switches);
	const choices = fromKeys(
		SETUP_MEDIA,
		(media) => picks[media] ?? defaultModel(media, { active, connected }),
	);
	return {
		needs,
		active,
		choices,
		providers: uniq(active.map((media) => choices[media].provider)),
	};
}
