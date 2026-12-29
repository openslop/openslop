import uniq from "lodash/uniq";
import { DEFAULT_MODELS, listModels } from "@/lib/connectors/models";
import {
	isByokProvider,
	type BYOKProvider,
} from "@/lib/connectors/provider-catalog";
import type { ModelEntry, ModelRef } from "@/lib/connectors/types";
import type { SetupMedia } from "./media-needs";

/** A model run on a BYOK provider key. */
export type ByokModel = ModelRef & { provider: BYOKProvider };

export type ModelOption = ModelEntry & ByokModel;

/** Every BYOK model that can run for a media. */
export const byokModels = (media: SetupMedia): ModelOption[] =>
	listModels(media).filter((option): option is ModelOption =>
		isByokProvider(option.provider),
	);

export const byokProvidersFor = (media: SetupMedia): BYOKProvider[] =>
	uniq(byokModels(media).map(({ provider }) => provider));

/** The model OpenSlop recommends for a media, on whichever provider serves it. */
export const isRecommended = (media: SetupMedia, { model }: ModelRef) =>
	DEFAULT_MODELS[media].model === model;

/** Fewest keys: a provider already connected, then one with a recommended model in play, then one serving more of the media in play, then more models. */
export function defaultProvider(
	media: SetupMedia,
	{ active, connected }: { active: SetupMedia[]; connected: BYOKProvider[] },
): BYOKProvider {
	const options = byokModels(media);
	const servedBy = active.map(byokProvidersFor);
	const recommendedBy = [media, ...active].flatMap((other) =>
		byokModels(other)
			.filter((option) => isRecommended(other, option))
			.map(({ provider }) => provider),
	);
	const ranked = byokProvidersFor(media).map((provider) => ({
		provider,
		connected: Number(connected.includes(provider)),
		recommends: Number(recommendedBy.includes(provider)),
		serves: servedBy.filter((providers) => providers.includes(provider)).length,
		models: options.filter((option) => option.provider === provider).length,
	}));
	const [best] = ranked.toSorted(
		(a, b) =>
			b.connected - a.connected ||
			b.recommends - a.recommends ||
			b.serves - a.serves ||
			b.models - a.models,
	);
	if (!best) throw new Error(`No BYOK provider serves ${media}`);
	return best.provider;
}

export function defaultModel(
	media: SetupMedia,
	context: { active: SetupMedia[]; connected: BYOKProvider[] },
): ByokModel {
	const provider = defaultProvider(media, context);
	const options = byokModels(media).filter(
		(option) => option.provider === provider,
	);
	const { model } =
		options.find((option) => isRecommended(media, option)) ?? options[0];
	return { provider, model };
}
