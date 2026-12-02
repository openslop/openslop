import { createAnthropic } from "@ai-sdk/anthropic";
import type { SharedV3ProviderOptions } from "@ai-sdk/provider";
import type { LanguageModelMiddleware } from "ai";
import { ANTHROPIC_TEXT_MODELS } from "@/lib/connectors/llm/anthropic/models";
import { isSvgUrl } from "@/lib/connectors/image/enums";
import { validateByProbe } from "../validate";
import type { AgentModel } from "./agent-model";
import {
	aiSdkAgentModel,
	type AiSdkVendor,
	type ImageLimits,
} from "./ai-sdk-llm";
import type { LLMProvider } from "./base";

type ModelId =
	(typeof ANTHROPIC_TEXT_MODELS)[keyof typeof ANTHROPIC_TEXT_MODELS]["id"];

const USD_PER_MTOK: Record<
	ModelId,
	{ input: number; output: number; cacheReadRate: number }
> = {
	"claude-opus-5-5": { input: 4, output: 20, cacheReadRate: 0.05 },
	"claude-opus-5": { input: 5, output: 25, cacheReadRate: 0.1 },
	"claude-sonnet-5": { input: 2, output: 10, cacheReadRate: 0.1 },
	"claude-haiku-4-5-20251001": { input: 1, output: 5, cacheReadRate: 0.1 },
};

const CACHE_WRITE_RATE = 1.25;

const PRICES = Object.fromEntries(
	Object.entries(USD_PER_MTOK).map(
		([modelId, { input, output, cacheReadRate }]) => [
			modelId,
			{
				input,
				output,
				cacheRead: input * cacheReadRate,
				cacheWrite: input * CACHE_WRITE_RATE,
			},
		],
	),
);

/** A prefix the API keeps between requests and bills at the cache-read rate. */
const CACHED_PREFIX: SharedV3ProviderOptions = {
	anthropic: { cacheControl: { type: "ephemeral" } },
};

/** The API's cap on images per request. Models with a 200k-token context window take fewer. */
const MAX_IMAGES_PER_REQUEST = 600;
const MAX_IMAGES_PER_REQUEST_BY_MODEL: Partial<Record<ModelId, number>> = {
	"claude-haiku-4-5-20251001": 100,
};

// Past this many images in one request, the API refuses any over MAX_IMAGE_EDGE_PX.
// Claude can't read SVG, so it gets the same raster copy as an oversized image.
const imageLimits = (modelId: string): ImageLimits => ({
	maxImages:
		MAX_IMAGES_PER_REQUEST_BY_MODEL[modelId as ModelId] ??
		MAX_IMAGES_PER_REQUEST,
	batchSize: 10,
	maxFullSize: 20,
	maxEdgePx: 3000,
	unreadable: isSvgUrl,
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
	name: "Anthropic",
	model: (apiKey, modelId) => createAnthropic({ apiKey })(modelId),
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

	/** Caching the last block too keeps a turn's transcript warm across its round trips. */
	agentModel(modelId: string): AgentModel {
		return aiSdkAgentModel(ANTHROPIC, this.apiKey, modelId);
	}
}
