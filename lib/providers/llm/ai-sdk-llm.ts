import type { LanguageModelV4 } from "@ai-sdk/provider";
import { resolveFullMediaType } from "@ai-sdk/provider-utils";
import {
	type LanguageModelMiddleware,
	type LanguageModelUsage,
	wrapLanguageModel,
} from "ai";
import {
	type BYOKProvider,
	PROVIDER_CATALOG,
} from "@/lib/connectors/provider-catalog";
import { fetchOk } from "@/lib/api/asset-bundle";
import { blobStore } from "@/lib/blob";
import { isLocalMode } from "@/lib/local-mode";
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

export type ImageRules = {
	maxImages: number;
	/** The URL the vendor is sent for an image. */
	sentUrl: (url: URL) => Promise<URL>;
};

/** What sets one vendor apart on the AI SDK; everything else is shared. */
export type AiSdkVendor = Pick<
	AgentModel,
	"providerOptions" | "cachedPrefix"
> & {
	model: (apiKey: string, modelId: string) => LanguageModelV4;
	costOf: (usage: LanguageModelUsage, modelId: string) => number;
	images: (modelId: string) => ImageRules;
	middleware?: LanguageModelMiddleware[];
};

/** Prices a turn's usage from a vendor's published rates. */
export const priceTable =
	(
		provider: BYOKProvider,
		prices: Readonly<Record<string, TokenPrice>>,
	): AiSdkVendor["costOf"] =>
	(usage, modelId) => {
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
	};

const IMAGES_DROPPED_PER_BATCH = 10;

/** In local mode our store is on the user's machine, where no vendor can fetch from. */
async function imageFile(mediaType: string, url: URL) {
	if (!(isLocalMode() && blobStore.holds(url.href)))
		return { mediaType, data: { type: "url" as const, url } };
	const data = {
		type: "data" as const,
		data: await (await fetchOk(url.href, "image")).bytes(),
	};
	// Not every vendor's SDK works out the format of bytes typed only `image/*`.
	return {
		mediaType: resolveFullMediaType({
			part: { type: "file", mediaType, data },
		}),
		data,
	};
}

const fitImages = ({ maxImages, sentUrl }: ImageRules) =>
	({
		// The AI SDK downloads an image whose URL the model doesn't list, and only a URL can be resized.
		overrideSupportedUrls: async ({ model }) => ({
			...(await model.supportedUrls),
			"image/*": [/^https?:\/\//],
		}),
		transformParams: async ({ params }) => {
			const prompt = keepNewestImages(params.prompt, {
				max: maxImages,
				batchSize: IMAGES_DROPPED_PER_BATCH,
			});
			return {
				...params,
				prompt: await replaceImageUrls(prompt, async ({ mediaType, data }) =>
					imageFile(mediaType, await sentUrl(data.url)),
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
				fitImages(vendor.images(modelId)),
				...(vendor.middleware ?? []),
			],
		}),
		providerOptions: vendor.providerOptions,
		cachedPrefix: vendor.cachedPrefix,
		costOf: (usage) => vendor.costOf(usage, modelId),
	};
}
