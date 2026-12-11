import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { ApiError, UnreachableError } from "@/lib/clients/http";
import { awaitCompletion } from "@/lib/clients/poll";
import { pictured } from "@/lib/connectors/characters";
import { BFL_IMAGE_MODELS } from "@/lib/connectors/image/bfl/models";
import {
	IMAGE_MIME_TYPES,
	type ImageFormat,
} from "@/lib/connectors/image/enums";
import { imageFormats } from "@/lib/connectors/image/models";
import { renderSize, type VendorParams } from "@/lib/connectors/models";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import type { ImageGenerateParams } from "@/lib/connectors/types";
import { DEFAULT_ASPECT_RATIO } from "@/lib/project/aspect-ratio";
import { BaseProvider, type RawResult } from "../base";
import type { ImageProvider } from "../types";
import { fromStatus, probe, rejected } from "../validate";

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
async function runBfl(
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

type RawImageResult = { url: string; format: ImageFormat } & RawResult;

type ModelId = (typeof BFL_IMAGE_MODELS)[keyof typeof BFL_IMAGE_MODELS]["id"];

type Dialect = {
	maxReferences: number;
	inputs: (references: string[], format: ImageFormat) => object;
};

const FLUX_2: Dialect = {
	maxReferences: 8,
	inputs: (references, format) => ({
		output_format: format === "jpg" ? "jpeg" : format,
		...Object.fromEntries(
			references.map((url, i) => [
				i === 0 ? "input_image" : `input_image_${i + 1}`,
				url,
			]),
		),
	}),
};

const DIALECTS: Record<ModelId, Dialect> = {
	"flux-3-image": {
		maxReferences: 10,
		inputs: (images) => (images.length > 0 ? { images } : {}),
	},
	"flux-2-pro": FLUX_2,
	"flux-2-max": FLUX_2,
};

const imageRef = (seat: number) => `Image ${seat}`;

function bflModel(model: string) {
	const entry = Object.values(BFL_IMAGE_MODELS).find(({ id }) => id === model);
	if (!entry)
		throw new Error(`Black Forest Labs has no image model "${model}"`);
	return entry;
}

export class BflImage
	extends BaseProvider<VendorParams<ImageGenerateParams>, RawImageResult>
	implements ImageProvider
{
	protected readonly blobConfig = { type: "image", provider: "bfl" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		const response = await probe(`${BASE_URL}/credits`, {
			headers: headersOf(this.apiKey),
		});
		// Reading the balance is free; a key that isn't even shaped like one answers 422.
		return response.status === 422 ? rejected : fromStatus(response);
	}

	protected toFiles({ url, format }: RawImageResult): BundleFile[] {
		return [
			{
				key: "image",
				filename: `output.${format}`,
				url,
				contentType: IMAGE_MIME_TYPES[format],
			},
		];
	}

	protected async _generate(params: VendorParams<ImageGenerateParams>) {
		const entry = bflModel(params.model);
		const { maxReferences, inputs } = DIALECTS[entry.id];
		const format = params.format ?? imageFormats(entry)[0];
		const { width, height } = renderSize(
			entry,
			DEFAULT_ASPECT_RATIO,
			params.resolution,
		);
		const cast = pictured(params.characterAssets ?? []).slice(0, maxReferences);
		const references = [
			...cast.map(({ avatarUrl }) => avatarUrl),
			...(params.referenceImages ?? []),
		].slice(0, maxReferences);
		const { url, costUsd } = await runBfl(this.apiKey, entry.id, {
			prompt: renderPrompt(params.prompt, seats(cast, imageRef)),
			width: params.width ?? width,
			height: params.height ?? height,
			...inputs(references, format),
		});
		return { url, format, costUsd };
	}
}
