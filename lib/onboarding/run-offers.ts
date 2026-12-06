import uniq from "lodash/uniq";
import uniqBy from "lodash/uniqBy";
import { modelGroup } from "@/lib/connectors/model-groups";
import { modelMaker } from "@/lib/connectors/model-makers";
import { listModels } from "@/lib/connectors/models";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import type { ModelEntry, ModelRef } from "@/lib/connectors/types";
import { SETUP_MEDIA, type SetupMedia } from "./media-needs";
import { ownKeyModels, primaryType } from "./model-choice";

/** What a way of running models offers across the media, read off the registries. */
function offer<T extends ModelRef & ModelEntry>(
	modelsFor: (media: SetupMedia) => T[],
) {
	const made = SETUP_MEDIA.filter((media) => modelsFor(media).length > 0);
	const models = made.flatMap(modelsFor);
	return {
		models,
		modelCount: uniq(
			models.map(({ provider, model }) => `${provider}/${model}`),
		).length,
		types: made.flatMap((media) => modelGroup(media).types),
	};
}

export function ownKeysOffer() {
	const { models, ...rest } = offer(ownKeyModels);
	return { ...rest, providers: uniq(models.map(({ provider }) => provider)) };
}

export function openslopOffer() {
	const { models, ...rest } = offer((media) =>
		listModels(primaryType(media)).filter(
			({ provider }) => provider === HOSTED_PROVIDER,
		),
	);
	return {
		...rest,
		makers: uniqBy(
			models.flatMap(({ model }) => modelMaker(model) ?? []),
			"brand",
		),
	};
}
