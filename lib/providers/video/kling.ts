import compact from "lodash/compact";
import { z } from "zod";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { KLING_VIDEO_MODELS } from "@/lib/connectors/video/kling/models";
import type { AspectRatio, MediaResolution } from "@/lib/project/aspect-ratio";
import { requestedSize } from "../requested-size";
import { validateByProbe } from "../validate";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import { directionOf } from "./direction";
import { castOmni } from "./kling-omni";

const BASE_URL = "https://api-singapore.klingai.com";

type KlingModel = (typeof KLING_VIDEO_MODELS)[keyof typeof KLING_VIDEO_MODELS];

type ModelId = KlingModel["id"];

type Settings = {
	resolution: MediaResolution;
	aspect_ratio: AspectRatio | "adaptive";
	duration: number;
};

type Content =
	| { type: "prompt"; text: string }
	| { type: "first_frame" | "refer_image"; url: string; id: string };

// Kling's list price for a video made without an input video.
const USD_PER_SEC: {
	[M in KlingModel as M["id"]]: Record<M["resolutions"][number], number>;
} = {
	"kling-4.0": { "720p": 0.157, "1080p": 0.235 },
	"kling-4.0-flash": { "720p": 0.094 },
};

const Refusal = z.object({ message: z.string() });

const Created = z.object({ id: z.string() });

const Tasks = z.array(
	z.object({
		status: z.enum(["submitted", "processing", "succeeded", "failed"]),
		message: z.string().nullish(),
		outputs: z
			.array(z.object({ type: z.string(), url: z.string().optional() }))
			.nullish(),
	}),
);

const authorized = (apiKey: string) => ({
	Authorization: `Bearer ${apiKey}`,
	"Content-Type": "application/json",
});

async function klingFetch<T>(
	apiKey: string,
	path: string,
	schema: z.ZodType<T>,
	body?: object,
): Promise<T> {
	const response = await fetch(`${BASE_URL}${path}`, {
		method: body ? "POST" : "GET",
		headers: authorized(apiKey),
		body: body && JSON.stringify(body),
	});
	if (!response.ok) {
		const refusal = Refusal.safeParse(
			await response.json().catch(() => undefined),
		);
		const reason = refusal.success
			? refusal.data.message
			: `answered ${response.status}`;
		throw new Error(`Kling: ${reason}`);
	}
	return z.object({ data: schema }).parse(await response.json()).data;
}

function klingModel(model: string): KlingModel {
	const entry = Object.values(KLING_VIDEO_MODELS).find(
		({ id }) => id === model,
	);
	if (!entry) throw new Error(`Kling has no video model "${model}"`);
	return entry;
}

function settingsOf(params: VideoRequest): Settings {
	const { resolution, width, height } = requestedSize(
		klingModel(params.model),
		params,
	);
	const frame = height > width ? "9:16" : "16:9";
	return {
		resolution,
		aspect_ratio: params.frameImage ? "adaptive" : frame,
		duration: params.duration ?? DEFAULT_DURATION_SEC,
	};
}

async function contentsOf(params: VideoRequest): Promise<Content[]> {
	const direction = directionOf(params);
	const { prompt, elements, referenceImages } = await castOmni(
		{
			...direction,
			// A Kling voice is made by its own async task first, so characters go in as pictures only.
			characters: direction.characters.map(
				({ voice: _, ...character }) => character,
			),
		},
		(seat) => `@image_${seat}`,
	);
	const { startFrame } = direction;
	const images = [
		...elements.map(({ avatarUrl }) => avatarUrl),
		...referenceImages,
	];
	return compact<Content>([
		{ type: "prompt", text: prompt },
		startFrame && { type: "first_frame", url: startFrame, id: "first_frame" },
		...images.map((url, i) => ({
			type: "refer_image" as const,
			url,
			id: `image_${i + 1}`,
		})),
	]);
}

function costOf(model: ModelId, { resolution, duration }: Settings): number {
	const perSec: Partial<Record<MediaResolution, number>> = USD_PER_SEC[model];
	const price = perSec[resolution];
	if (price === undefined)
		throw new Error(`No price for Kling's ${model} at ${resolution}`);
	return price * duration;
}

export class KlingVideo extends BaseVideoProvider {
	protected readonly blobConfig = { type: "video", provider: "kling" };

	constructor(private readonly apiKey: string) {
		super();
	}

	/** Listing one task is free and needs a key that can run models. */
	async validate() {
		return validateByProbe(`${BASE_URL}/tasks`, {
			method: "POST",
			headers: authorized(this.apiKey),
			body: JSON.stringify({ limit: 1 }),
		});
	}

	async submit(params: VideoRequest): Promise<string> {
		const { id } = klingModel(params.model);
		const { id: taskId } = await klingFetch(
			this.apiKey,
			`/omni-video/${id}`,
			Created,
			{ contents: await contentsOf(params), settings: settingsOf(params) },
		);
		return taskId;
	}

	protected async _poll(
		jobId: string,
		request: VideoRequest,
	): Promise<VideoJob> {
		const [task] = await klingFetch(
			this.apiKey,
			`/tasks?task_ids=${encodeURIComponent(jobId)}`,
			Tasks,
		);
		if (!task) throw new Error(`Kling has no task "${jobId}"`);
		if (task.status === "failed")
			throw new Error(`Kling: ${task.message ?? "video generation failed"}`);
		if (task.status !== "succeeded") return { kind: "pending" };
		const { id } = klingModel(request.model);
		return {
			kind: "completed",
			url: task.outputs?.find(({ type }) => type === "video")?.url,
			costUsd: costOf(id, settingsOf(request)),
		};
	}
}
