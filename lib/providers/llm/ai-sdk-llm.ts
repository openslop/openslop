import type {
	LanguageModelV4,
	SharedV3ProviderOptions,
} from "@ai-sdk/provider";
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
import {
	keepNewestImages,
	replaceImageUrls,
	toolResultImages,
} from "./tool-result-images";

/** USD per million tokens. */
export type TokenPrice = {
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
};

export type ImageLimits = {
	/** The API's cap on images per request, the oldest dropped `batchSize` at a time past it. */
	maxImages: number;
	batchSize: number;
	/** Past this many images, every one is sent at most `maxEdgePx` a side. */
	maxFullSize: number;
	maxEdgePx: number;
	/** An image the model can't read as it is, sent as a raster copy instead. */
	unreadable: (url: string) => boolean;
};

/** What sets one vendor apart on the AI SDK; everything else is shared. */
export type AiSdkVendor = {
	provider: BYOKProvider;
	model: (apiKey: string, modelId: string) => LanguageModelV4;
	providerOptions: SharedV3ProviderOptions;
	/** Marks a system message the provider keeps between requests. */
	cachedPrefix: SharedV3ProviderOptions;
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
	const { noCacheTokens, cacheReadTokens, cacheWriteTokens } =
		usage.inputTokenDetails;
	return (
		((noCacheTokens ?? 0) * price.input +
			(cacheReadTokens ?? 0) * price.cacheRead +
			(cacheWriteTokens ?? 0) * price.cacheWrite +
			(usage.outputTokens ?? 0) * price.output) /
		1_000_000
	);
}

const fitImages = (
	provider: BYOKProvider,
	{ maxImages, batchSize, maxFullSize, maxEdgePx, unreadable }: ImageLimits,
) =>
	({
		transformParams: async ({ params }) => {
			const prompt = keepNewestImages(params.prompt, {
				max: maxImages,
				batchSize,
			});
			const resizeAll = toolResultImages(prompt).length > maxFullSize;
			return {
				...params,
				prompt: await replaceImageUrls(prompt, async (url) =>
					resizeAll || unreadable(url.href)
						? resizedImage(provider, url, maxEdgePx)
						: url,
				),
			};
		},
	}) satisfies LanguageModelMiddleware;

/** Sloppy's model on one vendor: its images fitted to the API, its usage priced. */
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
