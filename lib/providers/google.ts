import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { z } from "zod";
import type { ValidationResult } from "@/lib/connectors/provider-key";
import { fromStatus, probe, rejected } from "./validate";

const API_URL = "https://generativelanguage.googleapis.com/v1beta";

/** The client every Google Gemini model is reached through. */
export const googleClient = (apiKey: string) =>
	createGoogleGenerativeAI({ apiKey });

const ErrorBodySchema = z.object({
	error: z.object({
		details: z.array(z.object({ reason: z.string().optional() })).default([]),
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

/** Listing one model is the cheapest call the API authenticates. */
export async function validateGoogleKey(
	apiKey: string,
): Promise<ValidationResult> {
	const response = await probe(`${API_URL}/models?pageSize=1`, {
		headers: { "x-goog-api-key": apiKey },
	});
	return (await rejectsKey(response)) ? rejected : fromStatus(response);
}
