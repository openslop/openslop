import pick from "lodash/pick";
import type { z } from "zod";
import { isByokProvider } from "@/lib/connectors/provider-catalog";
import type { ConnectorType, ModelRef, Provider } from "@/lib/connectors/types";
import type { ProviderType, Providers } from "@/lib/providers/types";
import { byokModel, hostedModel, type BYOKModelRef } from "./generation-schema";
import { createJob, updateJob } from "./jobs";
import { byokProviderFor } from "./providers/byok";
import { hostedProviderFor } from "./providers/openslop";
import {
	createHostedRouteHandler,
	createSessionRouteHandler,
} from "./route-handler";

/**
 * Everything that differs between the two route families, in one place: who
 * a generation route lets in, how it names its models, whose key a picked
 * model runs on, whether its streamed LLM spend is booked, and what it charges
 * for a vendor's cost. A route picks a family and a connector type; nothing
 * else about it varies.
 */
export type RouteFamily<TPicked extends ModelRef> = {
	createHandler: typeof createHostedRouteHandler;
	model: (type: ConnectorType) => z.ZodType<TPicked>;
	providerFor: <K extends ProviderType>(
		userId: string,
		type: K,
		picked: TPicked,
	) => Promise<Providers[K]>;
	/** Runs before the vendor, so an agent turn's ledger row lands while its project still exists. */
	openSpend: (
		userId: string,
		picked: TPicked & { projectId?: string },
	) => Promise<(costUsd: number) => Promise<unknown>>;
	priceUsd: (vendorUsd: number) => number;
};

const PLATFORM_FEE = 0.25;

const hostedPriceUsd = (vendorUsd: number) => vendorUsd * (1 + PLATFORM_FEE);

export const HOSTED: RouteFamily<ModelRef> = {
	createHandler: createHostedRouteHandler,
	model: hostedModel,
	providerFor: async (_userId, type, picked) =>
		hostedProviderFor(type, picked.model),
	openSpend: async (userId, picked) => {
		const { id } = await createJob({
			userId,
			projectId: picked.projectId,
			connectorType: "llm",
			request: pick(picked, "provider", "model"),
			status: "processing",
		});
		return (costUsd) =>
			updateJob(id, {
				status: "completed",
				cost_usd: hostedPriceUsd(costUsd),
			});
	},
	priceUsd: hostedPriceUsd,
};

export const BYOK: RouteFamily<BYOKModelRef> = {
	createHandler: createSessionRouteHandler,
	model: byokModel,
	providerFor: (userId, type, picked) =>
		byokProviderFor(userId, picked.provider, type),
	openSpend: async () => async () => {},
	priceUsd: (vendorUsd) => vendorUsd,
};

const isByokPick = (picked: ModelRef): picked is BYOKModelRef =>
	isByokProvider(picked.provider);

/** For the worker, which serves both families from one queue: the one place the server branches on the family. */
export const providerForPick = <K extends ProviderType>(
	userId: string,
	type: K,
	picked: ModelRef,
): Promise<Providers[K]> =>
	isByokPick(picked)
		? BYOK.providerFor(userId, type, picked)
		: HOSTED.providerFor(userId, type, picked);

export const familyFor = (provider: Provider) =>
	isByokProvider(provider) ? BYOK : HOSTED;
