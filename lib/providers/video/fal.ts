import { z } from "zod";
import type { Pictured } from "@/lib/connectors/characters";
import { renderSize } from "@/lib/connectors/models";
import { FAL_VIDEO_MODELS } from "@/lib/connectors/video/fal/models";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import {
	type AspectRatio,
	DEFAULT_ASPECT_RATIO,
	type MediaResolution,
} from "@/lib/project/aspect-ratio";
import { falPoll, falRun, falSubmit, validateFalKey } from "../fal";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import type { Direction } from "./conditioning";
import { castOmni } from "./kling";
import { castSeedance, SEEDANCE_2_5 } from "./seedance";

type FalModel = (typeof FAL_VIDEO_MODELS)[keyof typeof FAL_VIDEO_MODELS];

type ModelId = FalModel["id"];

type Shot = Direction & {
	duration: number;
	resolution: MediaResolution;
	aspectRatio: AspectRatio;
};

type FalRequest = {
	task: "text-to-video" | "reference-to-video";
	input: Record<string, unknown>;
};

const KLING_MAX_VOICES = 3;

const Voice = z.object({ voice_id: z.string() });

const klingVoice = async (apiKey: string, url: string): Promise<string> =>
	Voice.parse(
		await falRun(apiKey, "fal-ai/kling-video/create-voice", { voice_url: url }),
	).voice_id;

/** Each element as Kling takes it, the first few voiced ones speaking in their own voice. */
function klingElements(apiKey: string, elements: Pictured[]) {
	const speakers = elements
		.filter(({ voice }) => voice)
		.slice(0, KLING_MAX_VOICES);
	return Promise.all(
		elements.map(async (element) => ({
			frontal_image_url: element.avatarUrl,
			reference_image_urls: [element.avatarUrl],
			voice_id:
				element.voice && speakers.includes(element)
					? await klingVoice(apiKey, element.voice.url)
					: undefined,
		})),
	);
}

async function kling(shot: Shot, apiKey: string): Promise<FalRequest> {
	const { prompt, elements, referenceImages } = await castOmni(
		shot,
		(seat) => `@Element${seat}`,
	);
	const input = {
		prompt,
		duration: shot.duration,
		resolution: shot.resolution,
	};
	if (!shot.startFrame && elements.length + referenceImages.length === 0)
		return {
			task: "text-to-video",
			input: { ...input, aspect_ratio: shot.aspectRatio },
		};
	return {
		task: "reference-to-video",
		input: {
			...input,
			aspect_ratio: shot.startFrame ? "auto" : shot.aspectRatio,
			start_image_url: shot.startFrame,
			image_urls: referenceImages,
			elements: await klingElements(apiKey, elements),
		},
	};
}

async function seedance(shot: Shot): Promise<FalRequest> {
	const { prompt, referenceImages, referenceAudios } = await castSeedance(
		shot,
		SEEDANCE_2_5,
		(seat) => `@Image${seat}`,
	);
	const input = {
		prompt,
		duration: String(shot.duration),
		resolution: shot.resolution,
		aspect_ratio: shot.aspectRatio,
	};
	if (referenceImages.length + referenceAudios.length === 0)
		return { task: "text-to-video", input };
	return {
		task: "reference-to-video",
		input: {
			...input,
			image_urls: referenceImages,
			audio_urls: referenceAudios,
		},
	};
}

const REQUESTS: Record<
	ModelId,
	(shot: Shot, apiKey: string) => Promise<FalRequest>
> = {
	"kling/v4": kling,
	"bytedance/seedance-2.5": seedance,
};

// From each model's page on fal.ai, which bills Seedance per token and quotes this per second.
const USD_PER_SEC: {
	[M in FalModel as M["id"]]: Record<M["resolutions"][number], number>;
} = {
	"kling/v4": { "720p": 0.157, "1080p": 0.235 },
	"bytedance/seedance-2.5": { "720p": 0.473, "1080p": 1.164 },
};

const Output = z.object({ video: z.object({ url: z.string() }) });

function falModel(model: string): FalModel {
	const entry = Object.values(FAL_VIDEO_MODELS).find(({ id }) => id === model);
	if (!entry) throw new Error(`fal.ai has no video model "${model}"`);
	return entry;
}

function shotOf(params: VideoRequest): Shot {
	const { resolution, ...size } = renderSize(
		falModel(params.model),
		DEFAULT_ASPECT_RATIO,
		params.resolution,
	);
	const width = params.width ?? size.width;
	const height = params.height ?? size.height;
	return {
		prompt: params.prompt,
		startFrame: params.frameImage,
		characters: params.characterAssets ?? [],
		references: params.referenceImages ?? [],
		continuityFrames: params.continuityFrames ?? [],
		duration: params.duration ?? DEFAULT_DURATION_SEC,
		resolution,
		aspectRatio: height > width ? "9:16" : "16:9",
	};
}

function costOf(model: ModelId, { resolution, duration }: Shot): number {
	const perSec: Partial<Record<MediaResolution, number>> = USD_PER_SEC[model];
	const price = perSec[resolution];
	if (price === undefined)
		throw new Error(`No price for fal.ai's ${model} at ${resolution}`);
	return price * duration;
}

export class FalVideo extends BaseVideoProvider {
	protected readonly blobConfig = { type: "video", provider: "fal" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateFalKey(this.apiKey);
	}

	async submit(params: VideoRequest): Promise<string> {
		const { id } = falModel(params.model);
		const { task, input } = await REQUESTS[id](shotOf(params), this.apiKey);
		return falSubmit(this.apiKey, `${id}/${task}`, input);
	}

	protected async _poll(
		jobId: string,
		request: VideoRequest,
	): Promise<VideoJob> {
		const { id } = falModel(request.model);
		const job = await falPoll(this.apiKey, id, jobId);
		if (job.kind !== "completed") return job;
		return {
			kind: "completed",
			url: Output.parse(job.data).video.url,
			costUsd: costOf(id, shotOf(request)),
		};
	}
}
