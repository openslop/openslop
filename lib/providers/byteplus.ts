import { z } from "zod";
import { validateByProbe } from "./validate";

// From BytePlus's own SDK (byteplus-python-sdk-v2, byteplussdkarkruntime).
const BASE_URL = "https://ark.ap-southeast.bytepluses.com/api/v3";

const ErrorBody = z.object({
	error: z.object({ code: z.string().optional(), message: z.string() }),
});

const authorized = (apiKey: string) => ({ Authorization: `Bearer ${apiKey}` });

/** Calls ModelArk and parses its answer, surfacing ModelArk's own reason when it refuses. */
export async function byteplusFetch<T>(
	apiKey: string,
	path: string,
	schema: z.ZodType<T>,
	init: { method?: "GET" | "POST"; body?: unknown } = {},
): Promise<T> {
	const response = await fetch(`${BASE_URL}${path}`, {
		method: init.method ?? "GET",
		headers: {
			...authorized(apiKey),
			...(init.body !== undefined && { "content-type": "application/json" }),
		},
		body: init.body === undefined ? undefined : JSON.stringify(init.body),
	});
	const body: unknown = await response.json().catch(() => undefined);
	if (!response.ok) {
		const refused = ErrorBody.safeParse(body);
		throw new Error(
			`BytePlus: ${refused.success ? refused.data.error.message : `answered ${response.status}`}`,
		);
	}
	return schema.parse(body);
}

/** Listing one video task is free and needs a key that can run models. */
export const validateBytePlusKey = (apiKey: string) =>
	validateByProbe(`${BASE_URL}/contents/generations/tasks?page_size=1`, {
		headers: authorized(apiKey),
	});
