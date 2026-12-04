import type { IRequestVideo } from "@runware/sdk-js";
import compact from "lodash/compact";
import pickBy from "lodash/pickBy";
import { nanoid } from "nanoid";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { renderSize } from "@/lib/connectors/models";
import { RUNWARE_VIDEO_MODELS } from "@/lib/connectors/video/runware/models";
import {
	DEFAULT_ASPECT_RATIO,
	type Dimensions,
	type MediaResolution,
} from "@/lib/project/aspect-ratio";
import { validateRunwareKey, withRunware } from "../runware";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import type { Direction } from "./conditioning";
import { castOmni } from "./kling";
import { castSeedance, SEEDANCE_2_5, type SeedanceLimits } from "./seedance";

type Sources = Direction & {
	size: Dimensions;
	resolution?: MediaResolution;
};

type Conditioning = Pick<
	IRequestVideo,
	"positivePrompt" | "inputs" | "width" | "height"
> & {
	resolution?: MediaResolution;
	providerSettings?: Record<string, Record<string, unknown>>;
};

type Conditioner = (sources: Sources) => Promise<Conditioning>;

type InputLists = Partial<
	Record<
		"frameImages" | "referenceImages" | "referenceAudios" | "elements",
		unknown[]
	>
>;

const inputsOf = (lists: InputLists): Pick<Conditioning, "inputs"> => {
	const inputs = pickBy(lists, (items) => items.length > 0);
	return Object.keys(inputs).length > 0 ? { inputs } : {};
};

type OmniLimits = {
	maxDescription: number;
	soundSetting: boolean;
	resolutionWithFrame: boolean;
};

const klingOmni =
	(limits: OmniLimits): Conditioner =>
	async (sources) => {
		const { startFrame, size, resolution } = sources;
		const { prompt, elements, referenceImages } = await castOmni(
			sources,
			(seat) => `<<<element_${seat}>>>`,
		);
		return {
			positivePrompt: prompt,
			...inputsOf({
				frameImages: compact([
					startFrame && { image: startFrame, frame: "first" },
				]),
				elements: elements.map(({ name, avatarUrl, voice }) => ({
					// Runware keeps elements by id across requests, so each request makes its own.
					id: nanoid(20),
					description: name.slice(0, limits.maxDescription),
					frontalImage: avatarUrl,
					images: [avatarUrl],
					...(voice && { voices: [voice.url] }),
				})),
				referenceImages,
			}),
			...(limits.soundSetting && {
				providerSettings: { klingai: { sound: true } },
			}),
			...(startFrame ? limits.resolutionWithFrame && { resolution } : size),
		};
	};

const seedance =
	(limits: SeedanceLimits): Conditioner =>
	async (sources) => {
		const { prompt, referenceImages, referenceAudios } = await castSeedance(
			sources,
			limits,
			(seat) => `@Image ${seat}`,
		);
		return {
			positivePrompt: prompt,
			...inputsOf({ referenceImages, referenceAudios }),
			...sources.size,
		};
	};

type RunwareVideoTask = { status: string; videoURL?: string; cost?: number };

function toVideoJob({ status, videoURL, cost }: RunwareVideoTask): VideoJob {
	if (status === "success")
		return { kind: "completed", url: videoURL, costUsd: cost };
	if (status === "error") return { kind: "failed" };
	return { kind: "pending" };
}

type ModelId =
	(typeof RUNWARE_VIDEO_MODELS)[keyof typeof RUNWARE_VIDEO_MODELS]["id"];

const MAX_DESCRIPTION = 100;

// 3.0 rejects resolution without a video input.
const omni = klingOmni({
	maxDescription: MAX_DESCRIPTION,
	soundSetting: true,
	resolutionWithFrame: false,
});

const CONDITIONERS: Record<ModelId, Conditioner> = {
	// Runware allows 0.2 s over the 15 s, which covers a cut running a frame long.
	"bytedance:seedance@2.0-fast": seedance({
		maxReferences: 9,
		maxAudios: 3,
		minAudioSec: 2,
		totalAudioSec: 15,
		voicesNeedPictures: true,
	}),
	"bytedance:seedance@2.5": seedance(SEEDANCE_2_5),
	"klingai:kling-video@o3-standard": omni,
	"klingai:kling-video@o3-pro": omni,
	// 4.0 always makes sound and rejects providerSettings.
	"klingai:kling-video@4.0": klingOmni({
		maxDescription: MAX_DESCRIPTION,
		soundSetting: false,
		resolutionWithFrame: true,
	}),
};

const runwareModel = (model: string) =>
	Object.values(RUNWARE_VIDEO_MODELS).find(({ id }) => id === model);

export class RunwareVideo extends BaseVideoProvider {
	protected readonly blobConfig = { type: "video", provider: "runware" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateRunwareKey(this.apiKey);
	}

	async submit(params: VideoRequest): Promise<string> {
		const entry = runwareModel(params.model);
		if (!entry) throw new Error(`Runware has no video model "${params.model}"`);
		const { resolution, ...size } = renderSize(
			entry,
			DEFAULT_ASPECT_RATIO,
			params.resolution,
		);
		const conditioning = await CONDITIONERS[entry.id]({
			prompt: params.prompt,
			startFrame: params.frameImage,
			characters: params.characterAssets ?? [],
			references: params.referenceImages ?? [],
			continuityFrames: params.continuityFrames ?? [],
			size: {
				width: params.width ?? size.width,
				height: params.height ?? size.height,
			},
			resolution,
		});
		return withRunware(this.apiKey, async (runware) => {
			const result = await runware.videoInference({
				model: params.model,
				...conditioning,
				duration: params.duration ?? DEFAULT_DURATION_SEC,
				outputType: "URL",
				deliveryMethod: "async",
				includeCost: true,
				// Without this the SDK polls the task to completion before returning.
				skipResponse: true,
			});

			const video = Array.isArray(result) ? result[0] : result;
			if (!video?.taskUUID)
				throw new Error("Runware video inference returned no task");
			return video.taskUUID;
		});
	}

	protected async _poll(jobId: string): Promise<VideoJob> {
		return withRunware(this.apiKey, async (runware) => {
			const results = await runware.getResponse<RunwareVideoTask>({
				taskUUID: jobId,
			});

			const video = results?.[0];
			if (!video) throw new Error("Job not found");
			return toVideoJob(video);
		});
	}
}
