import { createGoogle } from "@ai-sdk/google";
import type { LanguageModelV4 } from "@ai-sdk/provider";
import type { LanguageModelMiddleware } from "ai";
import escapeRegExp from "lodash/escapeRegExp";
import { z } from "zod";
import { blobStore } from "@/lib/blob";
import { GOOGLE_LLM_MODELS } from "@/lib/connectors/llm/google/models";
import { resizedImage } from "../resized-image";
import { fromStatus, probe, rejected } from "../validate";
import type { AgentModel } from "./agent-model";
import {
	aiSdkAgentModel,
	type AiSdkVendor,
	type TokenPrice,
} from "./ai-sdk-llm";
import type { LLMProvider } from "./base";

type ModelId = (typeof GOOGLE_LLM_MODELS)[keyof typeof GOOGLE_LLM_MODELS]["id"];

// https://aistudio.google.com/docs/pricing, Standard tier from 2027-01-12.
// The SDK reports no cache writes, so their rate goes uncounted.
const PRICES: Record<ModelId, TokenPrice> = {
	"gemini-4-carbon": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
	"gemini-4-neon": { input: 3, output: 15, cacheRead: 0.15, cacheWrite: 3.75 },
	"gemini-helium": {
		input: 1.5,
		output: 7.5,
		cacheRead: 0.075,
		cacheWrite: 1.875,
	},
	"gemini-4-hydrogen": {
		input: 1.5,
		output: 7.5,
		cacheRead: 0.075,
		cacheWrite: 1.875,
	},
	"gemini-3.8-flash": {
		input: 1.5,
		output: 7.5,
		cacheRead: 0.15,
		cacheWrite: 1.5,
	},
};

/** Our images reach the middleware as links, so they are sized before they go inline. */
const keepOurLinks = {
	overrideSupportedUrls: async ({ model }) => ({
		...(await model.supportedUrls),
		// The SDK lowercases a URL before it matches these.
		"image/*": blobStore
			.assetsUrls()
			.map((assets) => new RegExp(`^${escapeRegExp(assets)}`, "i")),
	}),
} satisfies LanguageModelMiddleware;

const GOOGLE: AiSdkVendor = {
	provider: "google",
	// @ai-sdk/google is built on a newer @ai-sdk/provider than ai; both speak spec v4.
	model: (apiKey, modelId) =>
		createGoogle({ apiKey })(modelId) as LanguageModelV4,
	providerOptions: {},
	// Google caches a repeated prefix by itself, so there is nothing to mark.
	cachedPrefix: {},
	prices: PRICES,
	// Inline images count toward the API's 20 MB request cap, so each is sent small.
	images: () => ({
		maxImages: 60,
		sentUrl: (url) => resizedImage("google", url, 1024),
		inline: true,
	}),
	middleware: [keepOurLinks],
};

const ErrorBodySchema = z.object({
	error: z.object({
		details: z.array(z.object({ reason: z.string().optional() })),
	}),
});

/** Google answers a bad key with a 400 that names the reason, not a 401. */
async function rejectsKey(response: Response): Promise<boolean> {
	if (response.status !== 400) return false;
	const body = ErrorBodySchema.safeParse(
		await response.json().catch(() => null),
	);
	return (
		body.success &&
		body.data.error.details.some(({ reason }) => reason === "API_KEY_INVALID")
	);
}

export class GoogleLLM implements LLMProvider {
	constructor(private readonly apiKey: string) {}

	/** Listing one model is the cheapest call the API authenticates. */
	async validate() {
		const response = await probe(
			"https://generativelanguage.googleapis.com/v1beta/models?pageSize=1",
			{ headers: { "x-goog-api-key": this.apiKey } },
		);
		return (await rejectsKey(response)) ? rejected : fromStatus(response);
	}

	agentModel(modelId: string): AgentModel {
		return aiSdkAgentModel(GOOGLE, this.apiKey, modelId);
	}
}
