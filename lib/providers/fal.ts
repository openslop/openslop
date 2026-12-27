import { ApiError, createFalClient } from "@fal-ai/client";
import { z } from "zod";
import { validateByProbe } from "./validate";

type FalJob = { kind: "pending" } | { kind: "completed"; data: unknown };

const clientOf = (apiKey: string) => createFalClient({ credentials: apiKey });

const ErrorBody = z.object({ detail: z.unknown() });

// fal reports a failed request as COMPLETED with an error.
const CompletedStatus = z.object({ error: z.string().optional() });

const messageOf = (body: unknown): string | undefined => {
	const parsed = ErrorBody.safeParse(body);
	if (!parsed.success) return undefined;
	const { detail } = parsed.data;
	return typeof detail === "string" ? detail : JSON.stringify(detail);
};

const throwIfFailed = (status: unknown) => {
	const { error } = CompletedStatus.parse(status);
	if (error) throw new Error(`fal.ai: ${error}`);
};

async function withFal<T>(call: () => Promise<T>): Promise<T> {
	try {
		return await call();
	} catch (error) {
		if (!(error instanceof ApiError)) throw error;
		throw new Error(`fal.ai: ${messageOf(error.body) ?? error.message}`, {
			cause: error,
		});
	}
}

/** The entry in a table of fal's models that has this id. */
export function falModel<Model extends { id: string }>(
	models: Record<string, Model>,
	id: string,
): Model {
	const entry = Object.values(models).find((model) => model.id === id);
	if (!entry) throw new Error(`fal.ai has no model "${id}"`);
	return entry;
}

/** Queues a request and resolves to fal's id for it. */
export const falSubmit = (
	apiKey: string,
	endpoint: string,
	input: Record<string, unknown>,
): Promise<string> =>
	withFal(async () => {
		const { request_id } = await clientOf(apiKey).queue.submit(endpoint, {
			input,
		});
		return request_id;
	});

/** Where a queued request stands, with its output once it's done. */
export const falPoll = (
	apiKey: string,
	endpoint: string,
	requestId: string,
): Promise<FalJob> =>
	withFal(async () => {
		const client = clientOf(apiKey);
		const status = await client.queue.status(endpoint, { requestId });
		if (status.status !== "COMPLETED") return { kind: "pending" };
		throwIfFailed(status);
		const { data } = await client.queue.result(endpoint, { requestId });
		return { kind: "completed", data };
	});

/** Runs a short request and waits for its output, like making a voice. */
export const falRun = (
	apiKey: string,
	endpoint: string,
	input: Record<string, unknown>,
): Promise<unknown> =>
	withFal(async () => (await clientOf(apiKey).run(endpoint, { input })).data);

/** Queues a long request and waits for its output, like making a song. */
export const falSubscribe = (
	apiKey: string,
	endpoint: string,
	input: Record<string, unknown>,
): Promise<unknown> =>
	withFal(async () => {
		const { data } = await clientOf(apiKey).subscribe(endpoint, {
			input,
			onQueueUpdate: throwIfFailed,
		});
		return data;
	});

/** Listing assets is free and open to any key that can run models. */
export const validateFalKey = (apiKey: string) =>
	validateByProbe("https://api.fal.ai/v1/assets/collections?limit=1", {
		headers: { Authorization: `Key ${apiKey}` },
	});
