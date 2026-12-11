import { z } from "zod";
import { validateByProbe } from "./validate";

// From BytePlus's own SDK (byteplus-python-sdk-v2, byteplussdkarkruntime).
const BASE_URL = "https://ark.ap-southeast.bytepluses.com/api/v3";

const ErrorBody = z.object({
	error: z.object({ code: z.string().optional(), message: z.string() }),
});

const authorized = (apiKey: string) => ({ Authorization: `Bearer ${apiKey}` });

/** Calls ModelArk, POSTing the payload when there is one, and surfaces ModelArk's own reason when it refuses. */
export async function byteplusFetch<T>(
	apiKey: string,
	path: string,
	schema: z.ZodType<T>,
	payload?: unknown,
): Promise<T> {
	const response = await fetch(
		`${BASE_URL}${path}`,
		payload === undefined
			? { headers: authorized(apiKey) }
			: {
					method: "POST",
					headers: {
						...authorized(apiKey),
						"content-type": "application/json",
					},
					body: JSON.stringify(payload),
				},
	);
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
