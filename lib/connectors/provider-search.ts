import { MODELS, modalitiesFor } from "./models";
import uniq from "lodash/uniq";
import { PROVIDER_CATALOG } from "./provider-catalog";
import { PROVIDERS, type ConnectorType, type Provider } from "./types";

export type ProviderMatch = { provider: Provider; models: string[] };

/** Providers named by the query or serving a matching model in the browsed capabilities, with the models that matched. */
export function searchProviders(
	query: string,
	capabilities: ConnectorType[] | null,
): ProviderMatch[] {
	const needle = query.trim().toLowerCase();
	return PROVIDERS.flatMap((provider) => {
		const types = modalitiesFor(provider).filter(
			(type) => !capabilities || capabilities.includes(type),
		);
		if (types.length === 0) return [];
		if (!needle) return [{ provider, models: [] }];

		const models = uniq(
			types.flatMap((type) => Object.keys(MODELS[type][provider] ?? {})),
		).filter((name) => name.toLowerCase().includes(needle));
		const nameMatches = PROVIDER_CATALOG[provider].name
			.toLowerCase()
			.includes(needle);
		return nameMatches || models.length > 0 ? [{ provider, models }] : [];
	});
}
