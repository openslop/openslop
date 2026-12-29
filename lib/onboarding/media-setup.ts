import pick from "lodash/pick";
import uniq from "lodash/uniq";
import { listModels, type ConnectorModels } from "@/lib/connectors/models";
import {
	isByokProvider,
	type BYOKProvider,
} from "@/lib/connectors/provider-catalog";
import { MODEL_REF_KEYS } from "@/lib/connectors/types";
import { fromKeys } from "@/lib/utils";
import {
	activeMedia,
	mergeNeeds,
	SETUP_MEDIA,
	type MediaSwitches,
	type NeedLevel,
	type SetupMedia,
} from "./media-needs";
import { defaultModel, type ByokModel } from "./model-choice";
import { formatTypesFor } from "./format-types";

/** Someone who skips picking is set up as if just exploring. */
export const UNDECIDED = "exploring";

export type MediaSetup = {
	needs: Record<SetupMedia, NeedLevel>;
	active: SetupMedia[];
	choices: Record<SetupMedia, ByokModel>;
	/** The providers the active media need keys for. */
	providers: BYOKProvider[];
};

/** The setup a person's picks ask for, their own switches and models over the defaults. */
export function mediaSetup({
	formatTypes,
	switches,
	picks,
	connected,
}: {
	formatTypes: string[];
	switches: MediaSwitches;
	picks: Partial<Record<SetupMedia, ByokModel>>;
	connected: BYOKProvider[];
}): MediaSetup {
	const picked = formatTypesFor(formatTypes);
	const needs = mergeNeeds(
		(picked.length > 0 ? picked : formatTypesFor([UNDECIDED])).map(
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

/** The account defaults a setup saves: each active media's choice, and captions from a provider it connects. */
export function setupModels({
	active,
	choices,
	providers,
}: MediaSetup): ConnectorModels {
	const captions = listModels("captions").find(
		({ provider }) => isByokProvider(provider) && providers.includes(provider),
	);
	return {
		...pick(choices, active),
		...(captions && { captions: pick(captions, MODEL_REF_KEYS) }),
	};
}
