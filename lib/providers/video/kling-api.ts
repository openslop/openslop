import { createHmac } from "node:crypto";
import { z } from "zod";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { renderSize } from "@/lib/connectors/models";
import { PROVIDER_CATALOG } from "@/lib/connectors/provider-catalog";
import { KLING_VIDEO_MODELS } from "@/lib/connectors/video/kling/models";
import {
	type AspectRatio,
	DEFAULT_ASPECT_RATIO,
	type MediaResolution,
} from "@/lib/project/aspect-ratio";
import { validateByProbe } from "../validate";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import { castOmni } from "./kling";

const BASE_URL = "https://api-singapore.klingai.com";

const TOKEN_TTL_SEC = 1800;

/** Kling issues an access key and a secret key; the account stores them as one `access:secret` key. */
const KeyPair = z
	.string()
	.transform((key) => key.split(":"))
	.pipe(z.tuple([z.string().min(1), z.string().min(1)]));

const unpaired = {
	ok: false,
	error: `Paste your Kling access key and secret key as ${PROVIDER_CATALOG.kling.keyFormat}.`,
} as const;

const ErrorBody = z.object({ code: z.number(), message: z.string() });

const base64url = (value: string) => Buffer.from(value).toString("base64url");

export function klingToken(apiKey: string, nowSec = Date.now() / 1000) {
	const [accessKey, secretKey] = KeyPair.parse(apiKey);
	const now = Math.floor(nowSec);
	const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
	const claims = base64url(
		JSON.stringify({ iss: accessKey, exp: now + TOKEN_TTL_SEC, nbf: now - 5 }),
	);
	const signature = createHmac("sha256", secretKey)
		.update(`${header}.${claims}`)
		.digest("base64url");
	return `${header}.${claims}.${signature}`;
}

const authorized = (apiKey: string) => ({
	Authorization: `Bearer ${klingToken(apiKey)}`,
});

async function klingFetch<T>(
	apiKey: string,
	path: string,
	schema: z.ZodType<T>,
	body?: unknown,
): Promise<T> {
	const response = await fetch(`${BASE_URL}${path}`, {
		method: body === undefined ? "GET" : "POST",
		headers: { ...authorized(apiKey), "content-type": "application/json" },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
	const answer: unknown = await response.json().catch(() => undefined);
	const refused = ErrorBody.safeParse(answer);
	// Kling can answer 200 with a nonzero code when it refuses a task.
	if (refused.success && refused.data.code !== 0)
		throw new Error(`Kling: ${refused.data.message}`);
	if (!response.ok) throw new Error(`Kling answered ${response.status}`);
	return z.object({ data: schema }).parse(answer).data;
}

type KlingModel = (typeof KLING_VIDEO_MODELS)[keyof typeof KLING_VIDEO_MODELS];

type ModelId = KlingModel["id"];

type Settings = {
	resolution: MediaResolution;
	aspect_ratio: AspectRatio | "adaptive";
	duration: number;
};

type Content =
	| { type: "prompt"; text: string }
	| { type: "refer_image" | "first_frame"; url: string; id: string };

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
	const frame = height > width ? "9:16" : "16:9";
	return {
		model: entry.id,
		resolution,
		aspect_ratio: params.frameImage ? "adaptive" : frame,
		duration: params.duration ?? DEFAULT_DURATION_SEC,
	};
}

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
				type: "refer_image" as const,
				url,
				id: `image_${i + 1}`,
			})),
			...(startFrame
				? [{ type: "first_frame" as const, url: startFrame, id: "first_frame" }]
				: []),
		],
		settings,
	};
}

function costOf(
	model: ModelId,
	resolution: MediaResolution,
	durationSec: number,
): number {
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
	const { model, resolution, duration } = settingsOf(request);
	const video = task.outputs?.find(({ type }) => type === "video");
	const durationSec = video?.duration ?? duration;
	return {
		kind: "completed",
		url: video?.url ?? undefined,
		durationSec,
		costUsd: costOf(model, resolution, durationSec),
	};
}

export class KlingVideo extends BaseVideoProvider {
	protected readonly blobConfig = { type: "video", provider: "kling" };

	constructor(private readonly apiKey: string) {
		super();
	}

	/** Listing one video task is free and needs a key that can run models. */
	async validate() {
		return KeyPair.safeParse(this.apiKey).success
			? validateByProbe(
					`${BASE_URL}/v1/videos/text2video?pageNum=1&pageSize=1`,
					{
						headers: authorized(this.apiKey),
					},
				)
			: unpaired;
	}

	async submit(params: VideoRequest): Promise<string> {
		const { path, ...body } = await klingTask(params);
		const { id } = await klingFetch(this.apiKey, path, Created, body);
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
