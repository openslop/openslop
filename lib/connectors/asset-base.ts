import { AssetBundle } from "@/lib/api/asset-bundle";
import type { ResultKind } from "@/lib/canvas/types";
import { awaitCompletion } from "@/lib/clients/poll";
import { type AssetGateway, isTerminal } from "@/lib/gateway/base";
import { assetUrlField } from "./asset-url";
import { BaseConnector } from "./base";
import type { ResolvedConnectorConfig } from "./types";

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
		signal?: AbortSignal,
	): Promise<TResult> {
		signal?.throwIfAborted();
		const { jobId } = await this.gateway.generate(params);
		const settled = await awaitCompletion(
			() => this.gateway.poll(jobId, signal),
			(job) => isTerminal(job.status),
		);
		if (settled.status === "failed") {
			throw new Error(settled.error ?? "Generation failed");
		}
		if (!settled.result) {
			throw new Error("Generation completed without a result");
		}
		return {
			...(await this.resolveBundle(AssetBundle.fromResponse(settled.result))),
			costUsd: settled.costUsd ?? undefined,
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
		return {
			[assetUrlField(this.assetKey)]: bundle.resolve(this.assetKey),
			durationSec: bundle.durationSec,
		} as TResult;
	}
}
