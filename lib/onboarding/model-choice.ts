import uniq from "lodash/uniq";
import { modelGroup } from "@/lib/connectors/model-groups";
import { DEFAULT_MODELS, listModels } from "@/lib/connectors/models";
import {
	isByokProvider,
	type BYOKProvider,
} from "@/lib/connectors/provider-catalog";
import type {
	ModelEntry,
	ModelRef,
	VideoModelEntry,
} from "@/lib/connectors/types";
import type { SetupMedia } from "./media-needs";

/** A visual model also says how sharp and how long it renders. */
export type ModelOption = ModelRef &
	ModelEntry &
	Partial<Pick<VideoModelEntry, "resolutions" | "maxDurationSec">> & {
		provider: BYOKProvider;
	};

/** The connector type a media's models are listed under. */
export const primaryType = (media: SetupMedia) => modelGroup(media).types[0];

/** Every model the person's own keys can run for a media. */
export const ownKeyModels = (media: SetupMedia): ModelOption[] =>
	listModels(primaryType(media)).filter((option): option is ModelOption =>
		isByokProvider(option.provider),
	);

export const ownKeyProviders = (media: SetupMedia): BYOKProvider[] =>
	uniq(ownKeyModels(media).map(({ provider }) => provider));

/** The model OpenSlop recommends for a media, on whichever provider serves it. */
export const isRecommended = (media: SetupMedia, { model }: ModelRef) =>
	DEFAULT_MODELS[primaryType(media)].model === model;

/** A model run on one of the person's own keys. */
export type OwnKeyModel = ModelRef & { provider: BYOKProvider };

/** Fewest keys: a provider already connected, then one serving more of the media in play, then more models. */
export function defaultProvider(
	media: SetupMedia,
	{ active, connected }: { active: SetupMedia[]; connected: BYOKProvider[] },
): BYOKProvider {
	const options = ownKeyModels(media);
	const servedBy = active.map(ownKeyProviders);
	const ranked = ownKeyProviders(media).map((provider) => ({
		provider,
		connected: Number(connected.includes(provider)),
		serves: servedBy.filter((providers) => providers.includes(provider)).length,
		models: options.filter((option) => option.provider === provider).length,
	}));
	const [best] = ranked.toSorted(
		(a, b) =>
			b.connected - a.connected || b.serves - a.serves || b.models - a.models,
	);
	if (!best) throw new Error(`No provider of your own serves ${media}`);
	return best.provider;
}

export function defaultModel(
	media: SetupMedia,
	context: { active: SetupMedia[]; connected: BYOKProvider[] },
): OwnKeyModel {
	const provider = defaultProvider(media, context);
	const options = ownKeyModels(media).filter(
		(option) => option.provider === provider,
	);
	const { model } =
		options.find((option) => isRecommended(media, option)) ?? options[0];
	return { provider, model };
}
