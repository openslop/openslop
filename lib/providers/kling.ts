import { createHmac } from "node:crypto";
import { z } from "zod";
import type { ValidationResult } from "@/lib/connectors/provider-key";
import { validateByProbe } from "./validate";

const BASE_URL = "https://api-singapore.klingai.com";

const TOKEN_TTL_SEC = 1800;

/** Kling issues an access key and a secret key; the account stores them as one `access:secret` key. */
const KeyPair = z
	.string()
	.transform((key) => key.split(":"))
	.pipe(z.tuple([z.string().min(1), z.string().min(1)]));

const unpaired: ValidationResult = {
	ok: false,
	error: "Paste your Kling access key and secret key as accessKey:secretKey.",
};

const ErrorBody = z.object({ code: z.number(), message: z.string() });

const base64url = (value: string) => Buffer.from(value).toString("base64url");

export function klingToken(apiKey: string, nowSec = Date.now() / 1000) {
	const [accessKey, secretKey] = KeyPair.parse(apiKey);
	const now = Math.floor(nowSec);
	const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
	const claims = base64url(
		JSON.stringify({ iss: accessKey, exp: now + TOKEN_TTL_SEC, nbf: now - 5 }),
	);
	const signature = createHmac("sha256", secretKey)
		.update(`${header}.${claims}`)
		.digest("base64url");
	return `${header}.${claims}.${signature}`;
}

const authorized = (apiKey: string) => ({
	Authorization: `Bearer ${klingToken(apiKey)}`,
});

export async function klingFetch<T>(
	apiKey: string,
	path: string,
	schema: z.ZodType<T>,
	body?: unknown,
): Promise<T> {
	const response = await fetch(`${BASE_URL}${path}`, {
		method: body === undefined ? "GET" : "POST",
		headers: { ...authorized(apiKey), "content-type": "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
	const answer: unknown = await response.json().catch(() => undefined);
	const refused = ErrorBody.safeParse(answer);
	// Kling can answer 200 with a nonzero code when it refuses a task.
	if (!response.ok || (refused.success && refused.data.code !== 0))
		throw new Error(
			`Kling: ${refused.success ? refused.data.message : `answered ${response.status}`}`,
		);
	return z.object({ data: schema }).parse(answer).data;
}

/** Listing one video task is free and needs a key that can run models. */
export const validateKlingKey = async (
	apiKey: string,
): Promise<ValidationResult> =>
	KeyPair.safeParse(apiKey).success
		? validateByProbe(`${BASE_URL}/v1/videos/text2video?pageNum=1&pageSize=1`, {
				headers: authorized(apiKey),
			})
		: unpaired;
