import uniq from "lodash/uniq";
import uniqBy from "lodash/uniqBy";
import { modelMaker } from "@/lib/connectors/model-makers";
import { listModels } from "@/lib/connectors/models";
import { HOSTED_PROVIDER } from "@/lib/connectors/provider-catalog";
import { SETUP_MEDIA } from "./media-needs";
import { ownKeyModels, primaryType } from "./model-choice";

/** The providers your own keys can connect, read off the registries. */
export const ownKeyProviders = () =>
	uniq(SETUP_MEDIA.flatMap(ownKeyModels).map(({ provider }) => provider));

/** Who makes the models OpenSlop's own keys run, read off the registries. */
export const openslopMakers = () =>
	uniqBy(
		SETUP_MEDIA.flatMap((media) =>
			listModels(primaryType(media)).filter(
				({ provider }) => provider === HOSTED_PROVIDER,
			),
		).flatMap(({ model }) => modelMaker(model) ?? []),
		"brand",
	);
