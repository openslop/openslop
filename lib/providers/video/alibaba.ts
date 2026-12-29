import { z } from "zod";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { pictured, voiced } from "@/lib/connectors/characters";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import { ALIBABA_VIDEO_MODELS } from "@/lib/connectors/video/alibaba/models";
import { alibabaFetch, validateAlibabaKey } from "../alibaba";
import { type AudioLimits, audibleSpeakers } from "./speakers";
import { requestedSize } from "../requested-size";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import { directionOf, type Direction } from "./direction";

type AlibabaModel =
	(typeof ALIBABA_VIDEO_MODELS)[keyof typeof ALIBABA_VIDEO_MODELS];

// Model Studio's price per second in its international region.
const USD_PER_SEC: {
	[M in AlibabaModel as M["id"]]: Record<M["resolutions"][number], number>;
} = {
	"wan3.0-video": { "480p": 0.05, "720p": 0.1, "1080p": 0.2 },
	"wan3.0-video-prime": { "480p": 0.068, "720p": 0.14, "1080p": 0.28 },
};

const Created = z.object({ output: z.object({ task_id: z.string() }) });

const Usage = z.object({
	// Only Prime reports it, as the model it billed.
	served_model: z.string().optional(),
	SR: z.number(),
	output_video_duration: z.number(),
});

type Usage = z.infer<typeof Usage>;

const Task = z.object({
	output: z.object({
		task_status: z.string(),
		message: z.string().optional(),
		video_url: z.string().optional(),
	}),
	usage: Usage.optional(),
});

function alibabaModel(model: string): AlibabaModel {
	const entry = Object.values(ALIBABA_VIDEO_MODELS).find(
		({ id }) => id === model,
	);
	if (!entry) throw new Error(`Alibaba Cloud has no video model "${model}"`);
	return entry;
}

const MAX_IMAGES = 10;
// Wan's limit is a strict 15 s, and each of the five cuts can run a frame long.
const WAN_AUDIO: AudioLimits = {
	maxAudios: 5,
	minAudioSec: 1,
	totalAudioSec: 14.75,
};

type WanMedia = {
	type: "first_frame" | "reference_image" | "reference_audio";
	url: string;
};

type WanCast = { prompt: string; media: WanMedia[] };

/** Wan takes a first frame or references, never both, and its prompt names each reference by its place among its type. */
async function castWan({
	prompt,
	startFrame,
	characters,
	references,
	continuityFrames,
}: Direction): Promise<WanCast> {
	if (startFrame)
		return {
			prompt: renderPrompt(prompt),
			media: [{ type: "first_frame", url: startFrame }],
		};
	const cast = pictured(characters).slice(0, MAX_IMAGES);
	const images = [
		...cast.map(({ avatarUrl }) => avatarUrl),
		...references,
		...continuityFrames,
	].slice(0, MAX_IMAGES);
	const refOf = seats(cast, (seat) => `Image ${seat}`);
	const speakers = await audibleSpeakers(voiced(characters), WAN_AUDIO);
	const cues = speakers.map(
		({ name }, index) =>
			`${refOf(name)} speaks in the voice of Audio ${index + 1}.`,
	);
	return {
		prompt: [...cues, renderPrompt(prompt, refOf)].join(" "),
		media: [
			...images.map((url): WanMedia => ({ type: "reference_image", url })),
			...speakers.map(
				({ voice }): WanMedia => ({ type: "reference_audio", url: voice.url }),
			),
		],
	};
}

async function wanTask(params: VideoRequest) {
	const entry = alibabaModel(params.model);
	const { resolution, width, height } = requestedSize(entry, params);
	const aspectRatio = height > width ? "9:16" : "16:9";
	const { prompt, media } = await castWan(directionOf(params));
	return {
		model: entry.id,
		input: { prompt, ...(media.length > 0 && { media }) },
		parameters: {
			resolution: resolution.toUpperCase(),
			ratio: params.frameImage ? "adaptive" : aspectRatio,
			duration: params.duration ?? DEFAULT_DURATION_SEC,
		},
	};
}

/** Billed at the model that actually ran, which Prime can hand down to Wan 3.0. */
function costOf(
	model: string,
	{ served_model = model, SR, output_video_duration }: Usage,
): number {
	const perSec: Partial<Record<string, number>> =
		USD_PER_SEC[alibabaModel(served_model).id];
	const price = perSec[`${SR}p`];
	if (price === undefined)
		throw new Error(`No price for Alibaba Cloud's ${served_model} at ${SR}p`);
	return price * output_video_duration;
}

function toVideoJob(
	model: string,
	{ output, usage }: z.infer<typeof Task>,
): VideoJob {
	switch (output.task_status) {
		case "PENDING":
		case "RUNNING":
			return { kind: "pending" };
		case "SUCCEEDED":
			if (!usage) throw new Error("Alibaba Cloud reported no usage");
			return {
				kind: "completed",
				url: output.video_url,
				durationSec: usage.output_video_duration,
				costUsd: costOf(model, usage),
			};
		default:
			throw new Error(
				`Alibaba Cloud: ${output.message ?? `task ${output.task_status}`}`,
			);
	}
}

export class AlibabaVideo extends BaseVideoProvider {
	protected readonly blobConfig = { type: "video", provider: "alibaba" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateAlibabaKey(this.apiKey);
	}

	async submit(params: VideoRequest): Promise<string> {
		const { output } = await alibabaFetch(
			this.apiKey,
			"/services/aigc/video-generation/video-synthesis",
			Created,
			{
				method: "POST",
				headers: {
					"content-type": "application/json",
					"X-DashScope-Async": "enable",
				},
				body: JSON.stringify(await wanTask(params)),
			},
		);
		return output.task_id;
	}

	protected async _poll(
		jobId: string,
		request: VideoRequest,
	): Promise<VideoJob> {
		return toVideoJob(
			request.model,
			await alibabaFetch(
				this.apiKey,
				`/tasks/${encodeURIComponent(jobId)}`,
				Task,
			),
		);
	}
}
