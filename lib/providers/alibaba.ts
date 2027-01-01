import { z } from "zod";
import { PROVIDER_CATALOG } from "@/lib/connectors/provider-catalog";
import type { ValidationResult } from "@/lib/connectors/provider-key";
import { validateByProbe } from "./validate";

/** Model Studio serves new models only on each workspace's own host, so the account stores `workspaceId:apiKey`. */
const Account = z
	.string()
	.transform((key) => key.split(":"))
	.pipe(z.tuple([z.string().regex(/^[\w-]+$/), z.string().min(1)]))
	.transform(([workspaceId, apiKey]) => ({
		// Model Studio's international region, in Singapore.
		host: `https://${workspaceId}.ap-southeast-1.maas.aliyuncs.com`,
		headers: { Authorization: `Bearer ${apiKey}` },
	}));

const ErrorBody = z.object({ message: z.string() });

export async function alibabaFetch<T>(
	key: string,
	path: string,
	schema: z.ZodType<T>,
	init: {
		method?: "POST";
		headers?: Record<string, string>;
		body?: string;
	} = {},
): Promise<T> {
	const { host, headers } = Account.parse(key);
	const response = await fetch(`${host}/api/v1${path}`, {
		...init,
		headers: { ...headers, ...init.headers },
	});
	const body: unknown = await response.json().catch(() => undefined);
	if (!response.ok) {
		const reason =
			ErrorBody.safeParse(body).data?.message ?? `answered ${response.status}`;
		throw new Error(`Alibaba Cloud: ${reason}`);
	}
	return schema.parse(body);
}

/** Listing models checks the key against its own workspace. */
export const validateAlibabaKey = async (
	key: string,
): Promise<ValidationResult> => {
	const account = Account.safeParse(key);
	if (!account.success)
		return {
			ok: false,
			error: `Paste your Model Studio workspace ID and API key as ${PROVIDER_CATALOG.alibaba.keyFormat}.`,
		};
	const { host, headers } = account.data;
	return validateByProbe(`${host}/api/v1/models?page_size=1`, { headers });
};
