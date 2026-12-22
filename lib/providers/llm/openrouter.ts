import type {
	LanguageModelV4StreamPart,
	LanguageModelV4Usage,
} from "@ai-sdk/provider";
import type { LanguageModelMiddleware } from "ai";
import { z } from "zod";
import { isGifUrl, isSvgUrl } from "@/lib/connectors/image/enums";
import { openRouter, validateOpenRouterKey } from "../openrouter";
import type { AgentModel } from "./agent-model";
import {
	aiSdkAgentModel,
	type AiSdkVendor,
	type CostMeter,
} from "./ai-sdk-llm";
import type { LLMProvider } from "./base";
import { mapToolResultImages } from "./tool-result-images";

const BilledUsage = z.object({ cost: z.number() });

/** OpenRouter bills each answer in USD, which the AI SDK drops when it adds up a turn's usage. */
function reportedCost(): CostMeter {
	let costUsd = 0;
	const record = ({ raw }: LanguageModelV4Usage) => {
		// A failed answer reports no usage, and its own error is the one to show.
		if (raw) costUsd += BilledUsage.parse(raw).cost;
	};
	return {
		costOf: () => costUsd,
		middleware: {
			wrapGenerate: async ({ doGenerate }) => {
				const result = await doGenerate();
				record(result.usage);
				return result;
			},
			wrapStream: async ({ doStream }) => {
				const { stream, ...rest } = await doStream();
				const recorded = stream.pipeThrough(
					new TransformStream<
						LanguageModelV4StreamPart,
						LanguageModelV4StreamPart
					>({
						transform(part, controller) {
							if (part.type === "finish") record(part.usage);
							controller.enqueue(part);
						},
					}),
				);
				return { stream: recorded, ...rest };
			},
		},
	};
}

/** The OpenRouter SDK ignores the call's reasoning effort, and sends an image typed only "image" as a file. */
const translated = {
	// The SDK lists only a few image extensions, and the AI SDK downloads the rest before we can resize them.
	overrideSupportedUrls: async ({ model }) => ({
		...(await model.supportedUrls),
		"image/*": [/^https?:\/\//],
	}),
	transformParams: async ({ params }) => ({
		...params,
		prompt: mapToolResultImages(params.prompt, (image) => ({
			...image,
			mediaType: "image/*",
		})),
		providerOptions: {
			...params.providerOptions,
			openrouter: {
				...params.providerOptions?.openrouter,
				reasoning: { effort: params.reasoning ?? null },
			},
		},
	}),
} satisfies LanguageModelMiddleware;

const OPENROUTER: AiSdkVendor = {
	provider: "openrouter",
	model: (apiKey, modelId) => openRouter(apiKey).chat(modelId),
	providerOptions: {},
	// Claude caches only what is marked; the other models cache by themselves.
	cachedPrefix: { openrouter: { cacheControl: { type: "ephemeral" } } },
	meter: reportedCost,
	// Limits vary by model, so these fit the strictest: Claude refuses over 3000 px a side past 20 images.
	images: () => ({
		maxImages: 100,
		maxFullSize: 20,
		maxEdgePx: 2048,
		unreadable: (url) => isSvgUrl(url) || isGifUrl(url),
	}),
	middleware: [translated],
};

export class OpenRouterLLM implements LLMProvider {
	constructor(private readonly apiKey: string) {}

	async validate() {
		return validateOpenRouterKey(this.apiKey);
	}

	agentModel(modelId: string): AgentModel {
		return aiSdkAgentModel(OPENROUTER, this.apiKey, modelId);
	}
}
