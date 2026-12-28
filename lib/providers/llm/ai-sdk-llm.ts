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
import { isLocalMode } from "@/lib/local-mode";
import { resizedImage } from "../resized-image";
import type { AgentModel } from "./agent-model";
import {
	keepNewestImages,
	replaceImageUrls,
	toolResultImages,
} from "./tool-result-images";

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
	/** Past this many images, every one is sent at most `maxEdgePx` a side. */
	maxFullSize: number;
	maxEdgePx: number;
	/** An image the model can't read as it is, sent as a raster copy instead. */
	unreadable: (url: string) => boolean;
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
	{ maxImages, maxFullSize, maxEdgePx, unreadable }: ImageLimits,
) =>
	({
		transformParams: async ({ params }) => {
			const prompt = keepNewestImages(params.prompt, {
				max: maxImages,
				batchSize: IMAGES_DROPPED_PER_BATCH,
			});
			// In local mode a copy sits on the user's machine, where no vendor can fetch it.
			const resizeAll =
				!isLocalMode() && toolResultImages(prompt).length > maxFullSize;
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
