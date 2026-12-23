import type { LanguageModelV4 } from "@ai-sdk/provider";
import {
	type LanguageModelMiddleware,
	type LanguageModelUsage,
	wrapLanguageModel,
} from "ai";
import {
	type BYOKProvider,
	PROVIDER_CATALOG,
} from "@/lib/connectors/provider-catalog";
import { resizedImage } from "../resized-image";
import type { AgentModel } from "./agent-model";
import { keepNewestImages, replaceImageUrls } from "./tool-result-images";

/** USD per million tokens. */
type TokenRates = {
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
};

export type TokenPrice = TokenRates & {
	/** Rates for the whole request once its prompt passes `overTokens`. */
	longPrompt?: TokenRates & { overTokens: number };
};

export type ImageLimits = {
	maxImages: number;
	/** An image sent as a raster copy, at most `maxEdgePx` a side, instead of as it is. */
	needsResize: (url: string) => boolean;
	maxEdgePx: number;
};

/** What sets one vendor apart on the AI SDK; everything else is shared. */
export type AiSdkVendor = Pick<
	AgentModel,
	"providerOptions" | "cachedPrefix"
> & {
	provider: BYOKProvider;
	model: (apiKey: string, modelId: string) => LanguageModelV4;
	prices: Readonly<Record<string, TokenPrice>>;
	images: (modelId: string) => ImageLimits;
	middleware?: LanguageModelMiddleware[];
};

function costOf(
	{ provider, prices }: Pick<AiSdkVendor, "provider" | "prices">,
	modelId: string,
	usage: LanguageModelUsage,
): number {
	const price = prices[modelId];
	if (!price)
		throw new Error(
			`No price for ${PROVIDER_CATALOG[provider].name} model "${modelId}"`,
		);
	const {
		noCacheTokens = 0,
		cacheReadTokens = 0,
		cacheWriteTokens = 0,
	} = usage.inputTokenDetails;
	const promptTokens = noCacheTokens + cacheReadTokens + cacheWriteTokens;
	const rates =
		price.longPrompt && promptTokens > price.longPrompt.overTokens
			? price.longPrompt
			: price;
	return (
		(noCacheTokens * rates.input +
			cacheReadTokens * rates.cacheRead +
			cacheWriteTokens * rates.cacheWrite +
			(usage.outputTokens ?? 0) * rates.output) /
		1_000_000
	);
}

const IMAGES_DROPPED_PER_BATCH = 10;

const fitImages = (
	provider: BYOKProvider,
	{ maxImages, needsResize, maxEdgePx }: ImageLimits,
) =>
	({
		transformParams: async ({ params }) => {
			const prompt = keepNewestImages(params.prompt, {
				max: maxImages,
				batchSize: IMAGES_DROPPED_PER_BATCH,
			});
			return {
				...params,
				prompt: await replaceImageUrls(prompt, async (url) =>
					needsResize(url.href) ? resizedImage(provider, url, maxEdgePx) : url,
				),
			};
		},
	}) satisfies LanguageModelMiddleware;

export function aiSdkAgentModel(
	vendor: AiSdkVendor,
	apiKey: string,
	modelId: string,
): AgentModel {
	return {
		model: wrapLanguageModel({
			model: vendor.model(apiKey, modelId),
			middleware: [
				fitImages(vendor.provider, vendor.images(modelId)),
				...(vendor.middleware ?? []),
			],
		}),
		providerOptions: vendor.providerOptions,
		cachedPrefix: vendor.cachedPrefix,
		costOf: (usage) => costOf(vendor, modelId, usage),
	};
}
