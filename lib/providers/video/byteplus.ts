import { z } from "zod";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { renderSize } from "@/lib/connectors/models";
import { BYTEPLUS_VIDEO_MODELS } from "@/lib/connectors/video/byteplus/models";
import {
	DEFAULT_ASPECT_RATIO,
	type MediaResolution,
} from "@/lib/project/aspect-ratio";
import { byteplusFetch, validateBytePlusKey } from "../byteplus";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import {
	castSeedance,
	SEEDANCE_2_5,
	SEEDANCE_2_5_FLASH,
	type SeedanceLimits,
} from "./seedance";

type BytePlusModel =
	(typeof BYTEPLUS_VIDEO_MODELS)[keyof typeof BYTEPLUS_VIDEO_MODELS];

const LIMITS: Record<BytePlusModel["id"], SeedanceLimits> = {
	"dreamina-seedance-2-5-260628": SEEDANCE_2_5,
	"dreamina-seedance-2-5-flash-261115": SEEDANCE_2_5_FLASH,
};

// ModelArk's list price per million tokens for a task with no video input.
const USD_PER_MILLION_TOKENS: {
	[M in BytePlusModel as M["id"]]: Record<M["resolutions"][number], number>;
} = {
	"dreamina-seedance-2-5-260628": { "720p": 10.7, "1080p": 11.7 },
	"dreamina-seedance-2-5-flash-261115": { "720p": 7 },
};

const TASKS = "/contents/generations/tasks";

const Created = z.object({ id: z.string() });

const Task = z.discriminatedUnion("status", [
	z.object({
		status: z.literal("succeeded"),
		content: z.object({ video_url: z.string() }),
		duration: z.number().nullish(),
		usage: z.object({ completion_tokens: z.number() }),
	}),
	z.object({ status: z.enum(["queued", "running", "failed", "cancelled"]) }),
]);

function byteplusModel(model: string): BytePlusModel {
	const entry = Object.values(BYTEPLUS_VIDEO_MODELS).find(
		({ id }) => id === model,
	);
	if (!entry) throw new Error(`BytePlus has no video model "${model}"`);
	return entry;
}

// Seedance refuses a first frame alongside references, so it goes in last as a reference.
async function byteplusTask(params: VideoRequest) {
	const entry = byteplusModel(params.model);
	const { resolution, ...size } = renderSize(
		entry,
		DEFAULT_ASPECT_RATIO,
		params.resolution,
	);
	const width = params.width ?? size.width;
	const height = params.height ?? size.height;
	const { prompt, referenceImages, referenceAudios } = await castSeedance(
		{
			prompt: params.prompt,
			startFrame: params.frameImage,
			characters: params.characterAssets ?? [],
			references: params.referenceImages ?? [],
			continuityFrames: params.continuityFrames ?? [],
		},
		LIMITS[entry.id],
		(seat) => `@Image ${seat}`,
	);
	return {
		model: entry.id,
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
		resolution,
		ratio: height > width ? "9:16" : "16:9",
		duration: params.duration ?? DEFAULT_DURATION_SEC,
		generate_audio: true,
		watermark: false,
	};
}

function costOf(request: VideoRequest, tokens: number): number {
	const entry = byteplusModel(request.model);
	const { resolution } = renderSize(
		entry,
		DEFAULT_ASPECT_RATIO,
		request.resolution,
	);
	const perMillion: Partial<Record<MediaResolution, number>> =
		USD_PER_MILLION_TOKENS[entry.id];
	const price = perMillion[resolution];
	if (price === undefined)
		throw new Error(`No price for BytePlus's ${entry.id} at ${resolution}`);
	return (price * tokens) / 1_000_000;
}

function toVideoJob(
	task: z.infer<typeof Task>,
	request: VideoRequest,
): VideoJob {
	if (task.status === "succeeded")
		return {
			kind: "completed",
			url: task.content.video_url,
			durationSec: task.duration ?? undefined,
			costUsd: costOf(request, task.usage.completion_tokens),
		};
	if (task.status === "failed" || task.status === "cancelled")
		return { kind: "failed" };
	return { kind: "pending" };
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
		const { id } = await byteplusFetch(this.apiKey, TASKS, Created, {
			method: "POST",
			body: await byteplusTask(params),
		});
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
