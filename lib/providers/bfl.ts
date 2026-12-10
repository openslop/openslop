import { z } from "zod";
import { ApiError, UnreachableError } from "@/lib/clients/http";
import { awaitCompletion } from "@/lib/clients/poll";
import type { ValidationResult } from "@/lib/connectors/provider-key";
import { fromStatus, probe, rejected } from "./validate";

const BASE_URL = "https://api.bfl.ai/v1";
const USD_PER_CREDIT = 0.01;
const POLL_INTERVAL_MS = 1500;
const TIMEOUT_MS = 600_000;

const WORKING = ["Pending", "Reasoning", "Generating"];

const Submitted = z.object({ polling_url: z.url(), cost: z.number() });

const Task = z.object({ status: z.string(), result: z.unknown() });

const Output = z.object({ sample: z.url() });

const ErrorBody = z.object({ detail: z.unknown() });

const headersOf = (apiKey: string) => ({ "x-key": apiKey });

const bodyOf = (response: Response): Promise<unknown> =>
	response.json().catch(() => undefined);

function refusal({ status }: Response, body: unknown): ApiError {
	const { detail } = ErrorBody.safeParse(body).data ?? {};
	const reason =
		typeof detail === "string" ? detail : (JSON.stringify(detail) ?? status);
	return new ApiError(`Black Forest Labs: ${reason}`, null, status);
}

async function submit(apiKey: string, model: string, input: object) {
	const response = await fetch(`${BASE_URL}/${model}`, {
		method: "POST",
		headers: { ...headersOf(apiKey), "content-type": "application/json" },
		body: JSON.stringify(input),
	});
	const body = await bodyOf(response);
	if (!response.ok) throw refusal(response, body);
	return Submitted.parse(body);
}

async function pollTask(apiKey: string, url: string, signal: AbortSignal) {
	const response = await fetch(url, {
		headers: headersOf(apiKey),
		signal,
	}).catch((error: unknown) => {
		throw error instanceof TypeError ? new UnreachableError(error) : error;
	});
	const body = await bodyOf(response);
	// A failed task can answer 503 and still say so in its body.
	const task = Task.safeParse(body);
	if (!task.success) throw refusal(response, body);
	return task.data;
}

/** Runs a model and waits for its output, at a URL that soon expires. */
export async function runBfl(
	apiKey: string,
	model: string,
	input: object,
): Promise<{ url: string; costUsd: number }> {
	const { polling_url, cost } = await submit(apiKey, model, input);
	const deadline = AbortSignal.timeout(TIMEOUT_MS);
	const { status, result } = await awaitCompletion(
		() => pollTask(apiKey, polling_url, deadline),
		(task) => !WORKING.includes(task.status),
		POLL_INTERVAL_MS,
	);
	if (status !== "Ready") throw new Error(`Black Forest Labs: ${status}`);
	return { url: Output.parse(result).sample, costUsd: cost * USD_PER_CREDIT };
}

/** Reading the balance is free; a key that isn't even shaped like one answers 422. */
export async function validateBflKey(
	apiKey: string,
): Promise<ValidationResult> {
	const response = await probe(`${BASE_URL}/credits`, {
		headers: headersOf(apiKey),
	});
	return response.status === 422 ? rejected : fromStatus(response);
}
