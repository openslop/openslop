import { isAvifUrl, isGifUrl, isSvgUrl } from "@/lib/connectors/image/enums";
import { validateByProbe } from "./validate";

export const OPENAI_IMAGE_INPUT = {
	maxEdgePx: 2048,
	unreadable: (url: string) => isSvgUrl(url) || isGifUrl(url) || isAvifUrl(url),
};

/** Listing models is the cheapest call the API authenticates. */
export const validateOpenAIKey = (apiKey: string) =>
	validateByProbe("https://api.openai.com/v1/models", {
		headers: { Authorization: `Bearer ${apiKey}` },
	});
