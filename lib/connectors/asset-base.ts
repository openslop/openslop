import { AssetBundle } from "@/lib/api/asset-bundle";
import type { ResultKind } from "@/lib/canvas/types";
import type { AssetGateway } from "@/lib/gateway/base";
import { awaitOutput } from "@/lib/gateway/http";
import { bundledResult } from "./asset-url";
import { BaseConnector } from "./base";
import type { PluginContext, ResolvedConnectorConfig } from "./types";

/** A generation queued as a job on our API, polled until it settles, and read from the bundle it stored. */
export abstract class BaseJobConnector<
	TParams extends { prompt: string },
	TResult,
	TGateway extends AssetGateway<TParams> = AssetGateway<TParams>,
> extends BaseConnector<TParams, TResult> {
	constructor(
		protected gateway: TGateway,
		config: ResolvedConnectorConfig,
	) {
		super(config);
	}

	abstract resolveBundle(bundle: AssetBundle): Promise<TResult>;

	protected async _generate(
		params: TParams,
		{ signal, element }: PluginContext,
	): Promise<TResult> {
		const { jobId } = await this.gateway.generate(params, element);
		const { bundle, costUsd } = await awaitOutput(jobId, signal, (id, s) =>
			this.gateway.poll(id, s),
		);
		return {
			...(await this.resolveBundle(AssetBundle.fromResponse(bundle))),
			costUsd: costUsd ?? undefined,
		};
	}
}

/** A job whose bundle holds one media file. */
export abstract class BaseAssetConnector<
	TParams extends { prompt: string },
	TResult,
	TGateway extends AssetGateway<TParams> = AssetGateway<TParams>,
> extends BaseJobConnector<TParams, TResult, TGateway> {
	abstract readonly assetKey: ResultKind;

	async resolveBundle(bundle: AssetBundle): Promise<TResult> {
		return bundledResult(this.assetKey, bundle) as TResult;
	}
}
