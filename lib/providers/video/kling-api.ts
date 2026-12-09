import { z } from "zod";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { renderSize } from "@/lib/connectors/models";
import { KLING_VIDEO_MODELS } from "@/lib/connectors/video/kling/models";
import {
	type AspectRatio,
	DEFAULT_ASPECT_RATIO,
	type MediaResolution,
} from "@/lib/project/aspect-ratio";
import { klingFetch, validateKlingKey } from "../kling";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import { castOmni } from "./kling";

type KlingModel = (typeof KLING_VIDEO_MODELS)[keyof typeof KLING_VIDEO_MODELS];

type ModelId = KlingModel["id"];

type Settings = {
	resolution: MediaResolution;
	aspect_ratio: AspectRatio | "adaptive";
	duration: number;
};

type Content = { type: string; text?: string; url?: string; id?: string };

type KlingTask =
	| { path: `/text-to-video/${ModelId}`; prompt: string; settings: Settings }
	| { path: `/omni-video/${ModelId}`; contents: Content[]; settings: Settings };

// Kling's price per second, matching fal.ai's resale of the same model.
const USD_PER_SEC: {
	[M in KlingModel as M["id"]]: Record<M["resolutions"][number], number>;
} = {
	"kling-4.0": { "720p": 0.157, "1080p": 0.235 },
	"kling-4.0-flash": { "720p": 0.094 },
};

const Created = z.object({ id: z.string() });

const Tasks = z.array(
	z.object({
		status: z.string(),
		outputs: z
			.array(
				z.object({
					type: z.string(),
					url: z.string().nullish(),
					duration: z.coerce.number().nullish(),
				}),
			)
			.nullish(),
	}),
);

function klingModel(model: string): KlingModel {
	const entry = Object.values(KLING_VIDEO_MODELS).find(
		({ id }) => id === model,
	);
	if (!entry) throw new Error(`Kling has no video model "${model}"`);
	return entry;
}

function settingsOf(params: VideoRequest): Settings & { model: ModelId } {
	const entry = klingModel(params.model);
	const { resolution, ...size } = renderSize(
		entry,
		DEFAULT_ASPECT_RATIO,
		params.resolution,
	);
	const width = params.width ?? size.width;
	const height = params.height ?? size.height;
	return {
		model: entry.id,
		resolution,
		aspect_ratio: height > width ? "9:16" : "16:9",
		duration: params.duration ?? DEFAULT_DURATION_SEC,
	};
}

/**
 * Text-to-video when nothing conditions the shot; otherwise omni-video, with
 * each pictured character and reference as an image the prompt names.
 */
async function klingTask(params: VideoRequest): Promise<KlingTask> {
	const { model, ...settings } = settingsOf(params);
	const startFrame = params.frameImage;
	const { prompt, elements, referenceImages } = await castOmni(
		{
			prompt: params.prompt,
			startFrame,
			// Kling's own API takes no voice, so characters go in as pictures only.
			characters: (params.characterAssets ?? []).map(
				({ voice: _, ...character }) => character,
			),
			references: params.referenceImages ?? [],
			continuityFrames: params.continuityFrames ?? [],
		},
		(seat) => `@image_${seat}`,
	);
	const images = [
		...elements.map(({ avatarUrl }) => avatarUrl),
		...referenceImages,
	];
	if (!startFrame && images.length === 0)
		return { path: `/text-to-video/${model}`, prompt, settings };
	return {
		path: `/omni-video/${model}`,
		contents: [
			{
				type: "prompt",
				text: startFrame
					? `The video starts exactly on @first_frame. ${prompt}`
					: prompt,
			},
			...images.map((url, i) => ({
				type: "refer_image",
				url,
				id: `image_${i + 1}`,
			})),
			...(startFrame
				? [{ type: "first_frame", url: startFrame, id: "first_frame" }]
				: []),
		],
		settings: {
			...settings,
			aspect_ratio: startFrame ? "adaptive" : settings.aspect_ratio,
		},
	};
}

function costOf(params: VideoRequest, durationSec: number): number {
	const { model, resolution } = settingsOf(params);
	const perSec: Partial<Record<MediaResolution, number>> = USD_PER_SEC[model];
	const price = perSec[resolution];
	if (price === undefined)
		throw new Error(`No price for Kling's ${model} at ${resolution}`);
	return price * durationSec;
}

function toVideoJob(
	[task]: z.infer<typeof Tasks>,
	request: VideoRequest,
): VideoJob {
	if (task?.status === "failed") return { kind: "failed" };
	if (task?.status !== "succeeded") return { kind: "pending" };
	const video = task.outputs?.find(({ type }) => type === "video");
	const durationSec =
		video?.duration ?? request.duration ?? DEFAULT_DURATION_SEC;
	return {
		kind: "completed",
		url: video?.url ?? undefined,
		durationSec,
		costUsd: costOf(request, durationSec),
	};
}

export class KlingVideo extends BaseVideoProvider {
	protected readonly blobConfig = { type: "video", provider: "kling" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateKlingKey(this.apiKey);
	}

	async submit(params: VideoRequest): Promise<string> {
		const { path, ...body } = await klingTask(params);
		const { id } = await klingFetch(this.apiKey, path, Created, {
			method: "POST",
			body,
		});
		return id;
	}

	protected async _poll(
		jobId: string,
		request: VideoRequest,
	): Promise<VideoJob> {
		const tasks = await klingFetch(
			this.apiKey,
			`/tasks?task_ids=${encodeURIComponent(jobId)}`,
			Tasks,
		);
		return toVideoJob(tasks, request);
	}
}
