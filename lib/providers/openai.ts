import { validateByProbe } from "./validate";

/** Listing models is the cheapest call the API authenticates. */
export const validateOpenAIKey = (apiKey: string) =>
	validateByProbe("https://api.openai.com/v1/models", {
		headers: { Authorization: `Bearer ${apiKey}` },
	});
