import { createAnthropic } from "@ai-sdk/anthropic";
import type { SharedV3ProviderOptions } from "@ai-sdk/provider";
import type { LanguageModelMiddleware } from "ai";
import { ANTHROPIC_LLM_MODELS } from "@/lib/connectors/llm/anthropic/models";
import { isAvifUrl, isSvgUrl } from "@/lib/connectors/image/enums";
import { validateByProbe } from "../validate";
import type { AgentModel } from "./agent-model";
import {
	aiSdkAgentModel,
	type AiSdkVendor,
	type ImageLimits,
	type TokenPrice,
} from "./ai-sdk-llm";
import type { LLMProvider } from "./base";

type ModelId =
	(typeof ANTHROPIC_LLM_MODELS)[keyof typeof ANTHROPIC_LLM_MODELS]["id"];

const PRICES: Record<ModelId, TokenPrice> = {
	"claude-fable-5-2": { input: 8, output: 40, cacheRead: 0.2, cacheWrite: 10 },
	"claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
	"claude-opus-5": { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
	"claude-sonnet-5-5": {
		input: 2,
		output: 10,
		cacheRead: 0.1,
		cacheWrite: 2.5,
	},
	"claude-sonnet-5": { input: 2, output: 10, cacheRead: 0.2, cacheWrite: 2.5 },
	"claude-haiku-5-5": {
		input: 0.1,
		output: 0.5,
		cacheRead: 0.01,
		cacheWrite: 0.125,
		longPrompt: {
			overTokens: 100_000,
			input: 0.5,
			output: 2.5,
			cacheRead: 0.05,
			cacheWrite: 0.625,
		},
	},
	"claude-haiku-4-5-20251001": {
		input: 1,
		output: 5,
		cacheRead: 0.1,
		cacheWrite: 1.25,
	},
};

/** A prefix the API keeps between requests and bills at the cache-read rate. */
const CACHED_PREFIX: SharedV3ProviderOptions = {
	anthropic: { cacheControl: { type: "ephemeral" } },
};

/** The API's cap on images per request. Models with a 200k-token context window take fewer. */
const MAX_IMAGES_PER_REQUEST = 600;
const MAX_IMAGES_PER_REQUEST_BY_MODEL: Partial<Record<ModelId, number>> = {
	"claude-haiku-4-5-20251001": 100,
};

const imageLimits = (modelId: string): ImageLimits => ({
	maxImages:
		MAX_IMAGES_PER_REQUEST_BY_MODEL[modelId as ModelId] ??
		MAX_IMAGES_PER_REQUEST,
	// Resized from the first: the API refuses Claude's thinking once an image before it changes.
	maxFullSize: 0,
	// Past 20 images in one request, the API refuses any over 3000 px a side.
	maxEdgePx: 3000,
	unreadable: (url) => isSvgUrl(url) || isAvifUrl(url),
});

type SchemaNode = Record<string, unknown>;

const schemaNodes = (schema: unknown): SchemaNode[] =>
	typeof schema === "object" && schema !== null
		? [schema as SchemaNode, ...Object.values(schema).flatMap(schemaNodes)]
		: [];

// https://platform.claude.com/docs/en/build-with-claude/structured-outputs#json-schema-limitations
const UNCOMPILABLE_KEYWORDS = [
	"oneOf",
	"propertyNames",
	"minimum",
	"maximum",
	"exclusiveMinimum",
	"exclusiveMaximum",
	"multipleOf",
	"minLength",
	"maxLength",
	"maxItems",
];

const uncompilable = (node: SchemaNode) =>
	UNCOMPILABLE_KEYWORDS.some((keyword) => keyword in node) ||
	(node.type === "object" && node.additionalProperties !== false) ||
	(typeof node.minItems === "number" && node.minItems > 1);

/** Marks each tool whose schema strict tool use compiles, so its input always parses. */
const strictTools = {
	transformParams: async ({ params }) => ({
		...params,
		tools: params.tools?.map((tool) =>
			tool.type === "function" &&
			!schemaNodes(tool.inputSchema).some(uncompilable)
				? { ...tool, strict: true }
				: tool,
		),
	}),
} satisfies LanguageModelMiddleware;

const ANTHROPIC: AiSdkVendor = {
	provider: "anthropic",
	model: (apiKey, modelId) => createAnthropic({ apiKey })(modelId),
	// Caching the last block too keeps a turn's transcript warm across its round trips.
	providerOptions: CACHED_PREFIX,
	cachedPrefix: CACHED_PREFIX,
	prices: PRICES,
	images: imageLimits,
	middleware: [strictTools],
};

export class AnthropicLLM implements LLMProvider {
	constructor(private readonly apiKey: string) {}

	/** Listing one model is the cheapest call the API authenticates. */
	async validate() {
		return validateByProbe("https://api.anthropic.com/v1/models?limit=1", {
			headers: {
				"x-api-key": this.apiKey,
				"anthropic-version": "2023-06-01",
			},
		});
	}

	agentModel(modelId: string): AgentModel {
		return aiSdkAgentModel(ANTHROPIC, this.apiKey, modelId);
	}
}
