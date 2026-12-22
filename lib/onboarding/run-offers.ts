import uniq from "lodash/uniq";
import uniqBy from "lodash/uniqBy";
import { modelMaker } from "@/lib/connectors/model-makers";
import { listModels } from "@/lib/connectors/models";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { SETUP_MEDIA } from "./media-needs";
import { byokModels, primaryType } from "./model-choice";

/** The BYOK providers that can be connected, read off the registries. */
export const byokProviders = () =>
	uniq(SETUP_MEDIA.flatMap(byokModels).map(({ provider }) => provider));

/** Who makes the hosted models, read off the registries. */
export const hostedMakers = () =>
	uniqBy(
		SETUP_MEDIA.flatMap((media) =>
			listModels(primaryType(media)).filter(
				({ provider }) => provider === HOSTED_PROVIDER,
			),
		).flatMap(({ model }) => modelMaker(model) ?? []),
		"brand",
	);
