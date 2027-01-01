import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { SharedV3ProviderOptions } from "@ai-sdk/provider";
import type { LanguageModelMiddleware } from "ai";
import { z } from "zod";
import { resizedImage } from "../resized-image";
import { validateByProbe } from "../validate";
import type { AgentModel } from "./agent-model";
import { aiSdkAgentModel, type AiSdkVendor } from "./ai-sdk-llm";
import type { LLMProvider } from "./base";

const BilledUsage = z.object({ cost: z.number() });

/** Claude and Qwen cache only what is marked; the other models cache by themselves. */
const CACHED_PREFIX: SharedV3ProviderOptions = {
	openrouter: { cacheControl: { type: "ephemeral" } },
};

/** The OpenRouter SDK ignores the call's own reasoning effort. */
const reasoningEffort = {
	transformParams: async ({ params }) => ({
		...params,
		providerOptions: {
			...params.providerOptions,
			openrouter: {
				...params.providerOptions?.openrouter,
				reasoning: { effort: params.reasoning },
			},
		},
	}),
} satisfies LanguageModelMiddleware;

/** The SDK lists only some image URLs, and the AI SDK downloads the rest, so they can't be resized. */
const imageUrls = {
	overrideSupportedUrls: () => ({ "image/*": [/^https?:\/\//] }),
} satisfies LanguageModelMiddleware;

const OPENROUTER: AiSdkVendor = {
	model: (apiKey, modelId) => createOpenRouter({ apiKey }).chat(modelId),
	// Caching the last block too keeps a turn's transcript warm across its round trips.
	providerOptions: CACHED_PREFIX,
	cachedPrefix: CACHED_PREFIX,
	// OpenRouter bills each answer in USD. A failed one reports no usage.
	costOf: ({ raw }) => (raw ? BilledUsage.parse(raw).cost : 0),
	// Limits vary by model, so every image is a copy that fits the strictest and stays the same all turn.
	images: () => ({
		maxImages: 100,
		sentUrl: (url) => resizedImage("openrouter", url, 2048),
	}),
	middleware: [imageUrls, reasoningEffort],
};

export class OpenRouterLLM implements LLMProvider {
	constructor(private readonly apiKey: string) {}

	/** Reading the key's own record is the cheapest call the API authenticates: its model list is public. */
	async validate() {
		return validateByProbe("https://openrouter.ai/api/v1/key", {
			headers: { Authorization: `Bearer ${this.apiKey}` },
		});
	}

	agentModel(modelId: string): AgentModel {
		return aiSdkAgentModel(OPENROUTER, this.apiKey, modelId);
	}
}
