import orderBy from "lodash/orderBy";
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

/** One on a provider already connected, then the recommended one. */
export function defaultModel(
	media: SetupMedia,
	connected: BYOKProvider[],
): ByokModel {
	const [best] = orderBy(
		byokModels(media),
		[
			({ provider }) => connected.includes(provider),
			(option) => isRecommended(media, option),
		],
		["desc", "desc"],
	);
	if (!best) throw new Error(`No BYOK provider serves ${media}`);
	return { provider: best.provider, model: best.model };
}
