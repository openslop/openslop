import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { validateByProbe } from "./validate";

export const openRouter = (apiKey: string) =>
	createOpenRouter({ apiKey, appName: "OpenSlop" });

/** Reading the key's own record is the cheapest call the API authenticates: its model list is public. */
export const validateOpenRouterKey = (apiKey: string) =>
	validateByProbe("https://openrouter.ai/api/v1/key", {
		headers: { Authorization: `Bearer ${apiKey}` },
	});
