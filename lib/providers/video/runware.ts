import type { IRequestVideo } from "@runware/sdk-js";
import compact from "lodash/compact";
import pickBy from "lodash/pickBy";
import { nanoid } from "nanoid";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
import { RUNWARE_VIDEO_MODELS } from "@/lib/connectors/video/runware/models";
import type {
	AspectRatio,
	Dimensions,
	MediaResolution,
} from "@/lib/project/aspect-ratio";
import { renderPrompt } from "@/lib/connectors/name-refs";
import { validateRunwareKey, withRunware } from "../runware";
import { requestedSize } from "../requested-size";
import { BaseVideoProvider, type VideoJob, type VideoRequest } from "./base";
import { directionOf, type Direction } from "./direction";
import { castOmni } from "./kling";
import {
	castSeedance,
	SEEDANCE_2_6,
	SEEDANCE_2_6_FLASH,
	type SeedanceLimits,
} from "./seedance";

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

const MAX_DESCRIPTION = 100;

type OmniLimits = {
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
					description: name.slice(0, MAX_DESCRIPTION),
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
		);
		return {
			positivePrompt: prompt,
			...inputsOf({ referenceImages, referenceAudios }),
			...sources.size,
		};
	};

/** Kling 4.5 takes only these 1080p frames, a little off the standard ones. */
const KLING_4_5_SIZES: Record<AspectRatio, Dimensions> = {
	"16:9": { width: 1888, height: 1072 },
	"9:16": { width: 1072, height: 1888 },
};

/** Kling 4.5 takes no references or voices here, only a start frame. */
const kling45: Conditioner = async ({
	prompt,
	startFrame,
	size,
	resolution,
}) => {
	const positivePrompt = renderPrompt(prompt);
	if (startFrame)
		return {
			positivePrompt,
			inputs: { frameImages: [{ image: startFrame, frame: "first" }] },
			resolution,
		};
	const aspectRatio = size.height > size.width ? "9:16" : "16:9";
	return { positivePrompt, ...KLING_4_5_SIZES[aspectRatio] };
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

// 3.0 rejects resolution without a video input.
const omni = klingOmni({
	soundSetting: true,
	resolutionWithFrame: false,
});

const CONDITIONERS: Record<ModelId, Conditioner> = {
	"bytedance:seedance@2.6": seedance(SEEDANCE_2_6),
	"bytedance:seedance@2.6-flash": seedance(SEEDANCE_2_6_FLASH),
	"klingai:kling-video@o3-standard": omni,
	"klingai:kling-video@o3-pro": omni,
	// 4.0 always makes sound and rejects providerSettings.
	"klingai:kling-video@4.0": klingOmni({
		soundSetting: false,
		resolutionWithFrame: true,
	}),
	"klingai:kling-video@4.5-preview": kling45,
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
		const { resolution, ...size } = requestedSize(entry, params);
		const conditioning = await CONDITIONERS[entry.id]({
			...directionOf(params, entry),
			size,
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
