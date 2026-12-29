import type { LanguageModelV4, SharedV4FileData } from "@ai-sdk/provider";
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
import escapeRegExp from "lodash/escapeRegExp";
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
	/** For a vendor that follows no image link: our images go as bytes. */
	inline?: boolean;
};

/** What sets one vendor apart on the AI SDK; everything else is shared. */
export type AiSdkVendor = Pick<
	AgentModel,
	"providerOptions" | "cachedPrefix"
> & {
	provider: BYOKProvider;
	model: (apiKey: string, modelId: string) => LanguageModelV4;
	prices: Readonly<Record<string, TokenPrice>>;
	images: (modelId: string) => ImageRules;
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

/** Bytes, not a link, for a vendor that follows none, and in local mode, where our store is on the user's machine. */
const imageData = async (
	url: URL,
	inline: boolean,
): Promise<SharedV4FileData> =>
	(inline || isLocalMode()) && blobStore.holds(url.href)
		? { type: "data", data: await (await fetchOk(url.href, "image")).bytes() }
		: { type: "url", url };

/** Keeps our images links until they are fitted, which the SDK would otherwise download whole. */
const OUR_IMAGES = blobStore
	.assetsUrls()
	// The SDK lowercases a URL before it matches these.
	.map((assets) => new RegExp(`^${escapeRegExp(assets)}`, "i"));

const fitImages = ({ maxImages, sentUrl, inline = false }: ImageRules) =>
	({
		overrideSupportedUrls: async ({ model }) => {
			const supported = await model.supportedUrls;
			return {
				...supported,
				"image/*": [...(supported["image/*"] ?? []), ...OUR_IMAGES],
			};
		},
		transformParams: async ({ params }) => {
			const prompt = keepNewestImages(params.prompt, {
				max: maxImages,
				batchSize: IMAGES_DROPPED_PER_BATCH,
			});
			return {
				...params,
				prompt: await replaceImageUrls(prompt, async (url) =>
					imageData(await sentUrl(url), inline),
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
		costOf: (usage) => costOf(vendor, modelId, usage),
	};
}
