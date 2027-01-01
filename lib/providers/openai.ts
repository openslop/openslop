import { isAvifUrl, isGifUrl, isSvgUrl } from "@/lib/connectors/image/enums";
import { resizedImage } from "./resized-image";
import { validateByProbe } from "./validate";

const isUnreadable = (url: string) =>
	isSvgUrl(url) || isGifUrl(url) || isAvifUrl(url);

/** The API resizes large images itself, so only a format it can't read needs a copy. */
export const readableImage = async (url: URL): Promise<URL> =>
	isUnreadable(url.href) ? resizedImage("openai", url, 2048) : url;

/** Listing models is the cheapest call the API authenticates. */
export const validateOpenAIKey = (apiKey: string) =>
	validateByProbe("https://api.openai.com/v1/models", {
		headers: { Authorization: `Bearer ${apiKey}` },
	});
