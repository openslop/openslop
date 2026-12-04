import { AttributeSchema } from "./attributes/schema";
import {
	runAfterGenerate,
	runBeforeGenerate,
	runOnError,
	runTransformPrompt,
} from "./plugins";
import type {
	Connector,
	ConnectorPlugin,
	AssetConnectorType,
	ModelRef,
	PluginContext,
	ResolvedConnectorConfig,
} from "./types";

export abstract class BaseConnector<
	TParams extends { prompt: string } = { prompt: string },
	TResult = unknown,
> implements Connector {
	abstract readonly type: AssetConnectorType;
	protected plugins: ConnectorPlugin[];
	protected readonly model: ModelRef;

	static attributesFor(_model: ModelRef): AttributeSchema {
		return AttributeSchema.from([]);
	}

	constructor(config: ResolvedConnectorConfig) {
		this.plugins = config.plugins ?? [];
		this.model = config.model;
	}

	protected async prepareParams(
		params: TParams,
		ctx: PluginContext,
	): Promise<TParams> {
		const prompt = await runTransformPrompt(this.plugins, params.prompt, ctx);
		return runBeforeGenerate(
			this.plugins,
			{ ...params, ...this.model, prompt },
			ctx,
		);
	}

	async generate(params: TParams, ctx: PluginContext = {}): Promise<TResult> {
		try {
			const prepared = await this.prepareParams(params, ctx);
			ctx.signal?.throwIfAborted();
			const result = await this._generate(prepared, ctx.signal);
			return await runAfterGenerate(this.plugins, result, ctx);
		} catch (error) {
			await runOnError(this.plugins, error, ctx);
			throw error;
		}
	}

	protected abstract _generate(
		params: TParams,
		signal?: AbortSignal,
	): Promise<TResult>;
}
