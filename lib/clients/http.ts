import isUndefined from "lodash/isUndefined";
import mapValues from "lodash/mapValues";
import omitBy from "lodash/omitBy";
import type { z } from "zod";
import { ApiErrorEnvelope } from "@/lib/api/error-envelope";

export type QueryParams = Record<string, string | number | undefined>;

type RequestOptions = {
	method?: string;
	body?: unknown;
	params?: QueryParams;
	signal?: AbortSignal;
};

async function readErrorMessage(response: Response): Promise<string> {
	const body: unknown = await response.json().catch(() => undefined);
	return (
		ApiErrorEnvelope.safeParse(body).data?.error ??
		`${response.status} ${response.statusText}`
	);
}

function buildInit(method: string, body: unknown): RequestInit {
	if (body === undefined) return { method };
	if (body instanceof FormData) return { method, body };
	return {
		method,
		headers: { "content-type": "application/json" },
		body: JSON.stringify(body),
	};
}

export function buildUrl(url: string, params?: QueryParams): string {
	const query = new URLSearchParams(
		mapValues(omitBy(params, isUndefined), String),
	).toString();
	return query ? `${url}?${query}` : url;
}

/** The request never reached the server (offline, stalled connection, DNS). */
export class UnreachableError extends Error {
	constructor(cause: unknown) {
		super("Failed to reach the server", { cause });
		this.name = "UnreachableError";
	}
}

/** A route answered with an error; `requestId` finds the request in Vercel's logs. */
export class ApiError extends Error {
	constructor(
		message: string,
		readonly requestId: string | null,
	) {
		super(message);
		this.name = "ApiError";
	}
}

// fetch rejects with a TypeError only when no response came back at all;
// an abort is a DOMException and stays as-is.
function asUnreachable(error: unknown): never {
	if (error instanceof TypeError) throw new UnreachableError(error);
	throw error;
}

// Vercel Skew Protection serves a request carrying these from the deployment that built this page.
export const deploymentHeaders = (): Record<string, string> => {
	const deploymentId = process.env.NEXT_DEPLOYMENT_ID;
	return deploymentId ? { "x-deployment-id": deploymentId } : {};
};

function pinToDeployment(init?: RequestInit): RequestInit | undefined {
	const pin = Object.entries(deploymentHeaders());
	if (pin.length === 0) return init;
	const headers = new Headers(init?.headers);
	for (const [name, value] of pin) headers.set(name, value);
	return { ...init, headers };
}

/** `fetch` for our own API routes, surfacing their error envelope as a thrown `ApiError`. */
export const fetchOrThrow: typeof fetch = async (input, init) => {
	const response = await fetch(input, pinToDeployment(init)).catch(
		asUnreachable,
	);
	if (!response.ok)
		throw new ApiError(
			await readErrorMessage(response),
			response.headers.get("x-vercel-id"),
		);
	return response;
};

export const apiFetch = (
	url: string,
	{ method = "GET", body, params, signal }: RequestOptions = {},
): Promise<Response> =>
	fetchOrThrow(buildUrl(url, params), { ...buildInit(method, body), signal });

export async function apiJson<T>(
	url: string,
	schema: z.ZodType<T>,
	options?: RequestOptions,
): Promise<T> {
	const response = await apiFetch(url, options);
	return schema.parse(await response.json());
}
