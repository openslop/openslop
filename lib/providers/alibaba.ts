import { z } from "zod";
import type { ValidationResult } from "@/lib/connectors/provider-key";
import { validateByProbe } from "./validate";

/** Model Studio serves new models only on each workspace's own host, so the account stores `workspaceId:apiKey`. */
const Credentials = z
	.string()
	.transform((key) => key.split(":"))
	.pipe(z.tuple([z.string().regex(/^[\w-]+$/), z.string().min(1)]))
	.transform(([workspaceId, apiKey]) => ({ workspaceId, apiKey }));

const unpaired: ValidationResult = {
	ok: false,
	error:
		"Paste your Model Studio workspace ID and API key as workspaceId:apiKey.",
};

// Model Studio's international region, in Singapore.
const hostOf = (workspaceId: string) =>
	`https://${workspaceId}.ap-southeast-1.maas.aliyuncs.com`;

const ErrorBody = z.object({ code: z.string(), message: z.string() });

/** Calls Model Studio's native API, surfacing its own reason when it refuses. */
export async function alibabaFetch<T>(
	key: string,
	path: string,
	schema: z.ZodType<T>,
	init: { body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
	const { workspaceId, apiKey } = Credentials.parse(key);
	const response = await fetch(`${hostOf(workspaceId)}/api/v1${path}`, {
		method: init.body === undefined ? "GET" : "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			...(init.body !== undefined && { "content-type": "application/json" }),
			...init.headers,
		},
		body: init.body === undefined ? undefined : JSON.stringify(init.body),
	});
	const body: unknown = await response.json().catch(() => undefined);
	if (!response.ok) {
		const refused = ErrorBody.safeParse(body);
		throw new Error(
			`Alibaba Cloud: ${refused.success ? refused.data.message : `answered ${response.status}`}`,
		);
	}
	return schema.parse(body);
}

/** Listing models is free and checks the key against its own workspace. */
export const validateAlibabaKey = async (
	key: string,
): Promise<ValidationResult> => {
	const credentials = Credentials.safeParse(key);
	if (!credentials.success) return unpaired;
	const { workspaceId, apiKey } = credentials.data;
	return validateByProbe(`${hostOf(workspaceId)}/compatible-mode/v1/models`, {
		headers: { Authorization: `Bearer ${apiKey}` },
	});
};
