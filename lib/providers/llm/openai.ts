import type { SharedV3ProviderOptions } from "@ai-sdk/provider";
import { OPENAI_TEXT_MODELS } from "@/lib/connectors/llm/openai/models";
import { isSvgUrl } from "@/lib/connectors/image/enums";
import { openai, validateOpenAIKey } from "../openai";
import type { AgentModel } from "./agent-model";
import {
	aiSdkAgentModel,
	type AiSdkVendor,
	type TokenPrice,
} from "./ai-sdk-llm";
import type { LLMProvider } from "./base";

type ModelId =
	(typeof OPENAI_TEXT_MODELS)[keyof typeof OPENAI_TEXT_MODELS]["id"];

// https://developers.openai.com/api/docs/pricing, standard tier up to 272K tokens.
const PRICES: Record<ModelId, TokenPrice> = {
	"gpt-6.2-astra": { input: 8, output: 40, cacheRead: 0.4, cacheWrite: 10 },
	"gpt-6.2-sol": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
	"gpt-6.1-terra": { input: 1, output: 5, cacheRead: 0.05, cacheWrite: 1.25 },
	"gpt-6-luna": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

/** Each request carries the whole transcript, reasoning included, so OpenAI keeps none of it. */
const STATELESS: SharedV3ProviderOptions = { openai: { store: false } };

/** OpenAI caches a repeated prefix by itself, so there is nothing to mark. */
const NO_MARK: SharedV3ProviderOptions = {};

const isGifUrl = (url: string) => /\.gif(?:[?#]|$)/i.test(url);

const OPENAI: AiSdkVendor = {
	name: "OpenAI",
	model: (apiKey, modelId) => openai(apiKey).responses(modelId),
	providerOptions: STATELESS,
	cachedPrefix: NO_MARK,
	prices: PRICES,
	// The API reads neither SVG nor animated GIF, and resizes large images itself.
	images: () => ({
		maxImages: 1500,
		batchSize: 10,
		maxFullSize: Infinity,
		maxEdgePx: 2048,
		unreadable: (url) => isSvgUrl(url) || isGifUrl(url),
	}),
};

export class OpenAILLM implements LLMProvider {
	constructor(private readonly apiKey: string) {}

	async validate() {
		return validateOpenAIKey(this.apiKey);
	}

	agentModel(modelId: string): AgentModel {
		return aiSdkAgentModel(OPENAI, this.apiKey, modelId);
	}
}
