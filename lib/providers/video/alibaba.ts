import { z } from "zod";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { pictured, type Voiced, voiced } from "@/lib/connectors/characters";
import { renderSize } from "@/lib/connectors/models";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import { ALIBABA_VIDEO_MODELS } from "@/lib/connectors/video/alibaba/models";
import { DEFAULT_ASPECT_RATIO } from "@/lib/project/aspect-ratio";
import { alibabaFetch, validateAlibabaKey } from "../alibaba";
import { cutVoice, secondsCap } from "../audio-cut";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import type { Direction } from "./direction";

type AlibabaModel =
	(typeof ALIBABA_VIDEO_MODELS)[keyof typeof ALIBABA_VIDEO_MODELS];

// Model Studio's price per second in its international region.
const USD_PER_SEC: {
	[M in AlibabaModel as M["id"]]: Record<M["resolutions"][number], number>;
} = {
	"wan3.0-video": { "720p": 0.1, "1080p": 0.2 },
	"wan3.0-video-prime": { "720p": 0.14, "1080p": 0.28 },
};

const Created = z.object({ output: z.object({ task_id: z.string() }) });

const Usage = z.object({
	served_model: z.string(),
	SR: z.number(),
	output_video_duration: z.number(),
});

type Usage = z.infer<typeof Usage>;

const Task = z.object({
	output: z.object({
		task_status: z.string(),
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
const MAX_AUDIOS = 5;
const AUDIO_SEC = { min: 1, total: 15 };

type WanMedia = {
	type: "first_frame" | "reference_image" | "reference_audio";
	url: string;
};

type WanCast = { prompt: string; media: WanMedia[] };

const audible = async (characters: Voiced[]): Promise<Voiced[]> => {
	const heard = characters
		.filter(({ voice }) => voice.durationSec >= AUDIO_SEC.min)
		.slice(0, MAX_AUDIOS);
	const cap = secondsCap(
		heard.map(({ voice }) => voice.durationSec),
		AUDIO_SEC.total,
	);
	return Promise.all(
		heard.map(async (character) => ({
			...character,
			voice: await cutVoice(character.voice, cap),
		})),
	);
};

/**
 * What Wan sees and hears. It takes a first frame or references, never both,
 * and the prompt names each reference by its place among its type.
 */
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
	const speakers = await audible(voiced(characters));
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
	const { resolution, ...size } = renderSize(
		entry,
		DEFAULT_ASPECT_RATIO,
		params.resolution,
	);
	const portrait =
		(params.height ?? size.height) > (params.width ?? size.width);
	const { prompt, media } = await castWan({
		prompt: params.prompt,
		startFrame: params.frameImage,
		characters: params.characterAssets ?? [],
		references: params.referenceImages ?? [],
		continuityFrames: params.continuityFrames ?? [],
	});
	return {
		model: entry.id,
		input: { prompt, ...(media.length > 0 && { media }) },
		parameters: {
			resolution: resolution.toUpperCase(),
			ratio: params.frameImage ? "adaptive" : portrait ? "9:16" : "16:9",
			duration: params.duration ?? DEFAULT_DURATION_SEC,
		},
	};
}

/** Billed at the model that actually ran, which Prime can hand down to Wan 3.0. */
function costOf({ served_model, SR, output_video_duration }: Usage): number {
	const perSec: Partial<Record<string, number>> =
		USD_PER_SEC[alibabaModel(served_model).id];
	const price = perSec[`${SR}p`];
	if (price === undefined)
		throw new Error(`No price for Alibaba Cloud's ${served_model} at ${SR}p`);
	return price * output_video_duration;
}

function toVideoJob({ output, usage }: z.infer<typeof Task>): VideoJob {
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
				costUsd: costOf(usage),
			};
		default:
			return { kind: "failed" };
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
				body: await wanTask(params),
				headers: { "X-DashScope-Async": "enable" },
			},
		);
		return output.task_id;
	}

	protected async _poll(jobId: string): Promise<VideoJob> {
		return toVideoJob(
			await alibabaFetch(
				this.apiKey,
				`/tasks/${encodeURIComponent(jobId)}`,
				Task,
			),
		);
	}
}
