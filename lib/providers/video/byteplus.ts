import { z } from "zod";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { renderSize } from "@/lib/connectors/models";
import { BYTEPLUS_VIDEO_MODELS } from "@/lib/connectors/video/byteplus/models";
import { DEFAULT_ASPECT_RATIO } from "@/lib/project/aspect-ratio";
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

const TASKS = "/contents/generations/tasks";

const Created = z.object({ id: z.string() });

const Task = z.object({
	status: z.enum(["queued", "running", "succeeded", "failed", "cancelled"]),
	content: z.object({ video_url: z.string() }).nullish(),
	duration: z.number().nullish(),
});

function byteplusModel(model: string): BytePlusModel {
	const entry = Object.values(BYTEPLUS_VIDEO_MODELS).find(
		({ id }) => id === model,
	);
	if (!entry) throw new Error(`BytePlus has no video model "${model}"`);
	return entry;
}

/**
 * Every picture goes in as a reference image, the start frame last and named
 * in the prompt, since Seedance refuses a first frame alongside references.
 */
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

function toVideoJob(task: z.infer<typeof Task>): VideoJob {
	if (task.status === "succeeded")
		return {
			kind: "completed",
			url: task.content?.video_url,
			durationSec: task.duration ?? undefined,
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

	protected async _poll(jobId: string): Promise<VideoJob> {
		return toVideoJob(
			await byteplusFetch(
				this.apiKey,
				`${TASKS}/${encodeURIComponent(jobId)}`,
				Task,
			),
		);
	}
}
