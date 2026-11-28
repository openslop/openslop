import { AttributeSchema } from "./attributes/schema";
import { runBeforeGenerate, runTransformPrompt } from "./plugins";
import type {
	Connector,
	ConnectorPlugin,
	ConnectorType,
	ModelRef,
	PluginContext,
	ResolvedConnectorConfig,
} from "./types";

export abstract class BaseConnector<
	TParams extends { prompt: string } = { prompt: string },
	TResult = unknown,
> implements Connector {
	abstract readonly type: ConnectorType;
	protected plugins: ConnectorPlugin[];
	protected readonly model: ModelRef;

	/**
	 * Attribute schema for this connector type and model. Types with no
	 * element-settings UI (e.g. llm) inherit this empty default. For per-model
	 * sets, override and branch on the provider and model.
	 */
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
		return this._generate(await this.prepareParams(params, ctx), ctx.signal);
	}

	protected abstract _generate(
		params: TParams,
		signal?: AbortSignal,
	): Promise<TResult>;
}
