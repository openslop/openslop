import { z } from "zod";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { BYTEPLUS_VIDEO_MODELS } from "@/lib/connectors/video/byteplus/models";
import type { AspectRatio, MediaResolution } from "@/lib/project/aspect-ratio";
import {
	byteplusFetch,
	ErrorBody,
	TASKS,
	validateBytePlusKey,
} from "../byteplus";
import { requestedSize } from "../requested-size";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import { directionOf, type Direction } from "./direction";
import { castSeedance, SEEDANCE_2_5, type SeedanceLimits } from "./seedance";

type BytePlusModel =
	(typeof BYTEPLUS_VIDEO_MODELS)[keyof typeof BYTEPLUS_VIDEO_MODELS];

type Shot = Direction & {
	model: BytePlusModel["id"];
	duration: number;
	resolution: MediaResolution;
	aspectRatio: AspectRatio;
};

const LIMITS: Record<BytePlusModel["id"], SeedanceLimits> = {
	"dreamina-seedance-2-5-260628": SEEDANCE_2_5,
	"dreamina-seedance-2-5-flash-261115": {
		...SEEDANCE_2_5,
		maxReferences: 10,
		maxAudios: 5,
	},
};

// ModelArk's list price per million tokens for a task with no video input.
const USD_PER_MILLION_TOKENS: {
	[M in BytePlusModel as M["id"]]: Record<M["resolutions"][number], number>;
} = {
	"dreamina-seedance-2-5-260628": { "720p": 10.7, "1080p": 11.7 },
	"dreamina-seedance-2-5-flash-261115": { "720p": 7 },
};

const Created = z.object({ id: z.string() });

const Task = z.discriminatedUnion("status", [
	z.object({
		status: z.literal("succeeded"),
		content: z.object({ video_url: z.string() }),
		duration: z.number().nullish(),
		usage: z.object({ completion_tokens: z.number() }),
	}),
	ErrorBody.extend({ status: z.literal("failed") }),
	z.object({ status: z.enum(["queued", "running", "cancelled", "expired"]) }),
]);

function byteplusModel(model: string): BytePlusModel {
	const entry = Object.values(BYTEPLUS_VIDEO_MODELS).find(
		({ id }) => id === model,
	);
	if (!entry) throw new Error(`BytePlus has no video model "${model}"`);
	return entry;
}

function shotOf(params: VideoRequest): Shot {
	const entry = byteplusModel(params.model);
	const { resolution, width, height } = requestedSize(entry, params);
	return {
		...directionOf(params),
		model: entry.id,
		duration: params.duration ?? DEFAULT_DURATION_SEC,
		resolution,
		aspectRatio: height > width ? "9:16" : "16:9",
	};
}

async function byteplusTask(shot: Shot) {
	const { prompt, referenceImages, referenceAudios } = await castSeedance(
		shot,
		LIMITS[shot.model],
		(seat) => `@Image ${seat}`,
	);
	return {
		model: shot.model,
		content: [
			{ type: "text", text: prompt },
			...referenceImages.map((url) => ({
				type: "image_url",
				image_url: { url },
				role: "reference_image",
			})),
			...referenceAudios.map((url) => ({
				type: "audio_url",
				audio_url: { url },
				role: "reference_audio",
			})),
		],
		resolution: shot.resolution,
		ratio: shot.aspectRatio,
		duration: shot.duration,
		generate_audio: true,
		watermark: false,
	};
}

function costOf({ model, resolution }: Shot, tokens: number): number {
	const perMillion: Partial<Record<MediaResolution, number>> =
		USD_PER_MILLION_TOKENS[model];
	const price = perMillion[resolution];
	if (price === undefined)
		throw new Error(`No price for BytePlus's ${model} at ${resolution}`);
	return (price * tokens) / 1_000_000;
}

function toVideoJob(
	task: z.infer<typeof Task>,
	request: VideoRequest,
): VideoJob {
	switch (task.status) {
		case "succeeded":
			return {
				kind: "completed",
				url: task.content.video_url,
				durationSec: task.duration ?? undefined,
				costUsd: costOf(shotOf(request), task.usage.completion_tokens),
			};
		case "failed":
			throw new Error(`BytePlus: ${task.error.message}`);
		case "cancelled":
		case "expired":
			return { kind: "failed" };
		case "queued":
		case "running":
			return { kind: "pending" };
	}
}

export class BytePlusVideo extends BaseVideoProvider {
	protected readonly blobConfig = { type: "video", provider: "byteplus" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateBytePlusKey(this.apiKey);
	}

	async submit(params: VideoRequest): Promise<string> {
		const { id } = await byteplusFetch(
			this.apiKey,
			TASKS,
			Created,
			await byteplusTask(shotOf(params)),
		);
		return id;
	}

	protected async _poll(
		jobId: string,
		request: VideoRequest,
	): Promise<VideoJob> {
		return toVideoJob(
			await byteplusFetch(
				this.apiKey,
				`${TASKS}/${encodeURIComponent(jobId)}`,
				Task,
			),
			request,
		);
	}
}
