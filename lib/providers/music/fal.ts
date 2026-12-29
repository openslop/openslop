import { posix } from "node:path";
import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { isToggleOn } from "@/lib/canvas/types";
import type { VendorParams } from "@/lib/connectors/models";
import { FAL_MUSIC_MODELS } from "@/lib/connectors/music/fal/models";
import type { MusicGenerateParams } from "@/lib/connectors/types";
import { audioDurationSec } from "../audio-duration";
import { BaseProvider, type RawResult } from "../base";
import { falSubscribe, validateFalKey } from "../fal";
import { type AudioBytes, audioOf } from "../hosted-audio";
import type { MusicProvider } from "../types";

type MusicRequest = VendorParams<MusicGenerateParams>;

type ModelId = (typeof FAL_MUSIC_MODELS)[keyof typeof FAL_MUSIC_MODELS]["id"];

type FalRequest = {
	task?: "generate/instrumental" | "generate/song";
	input: Record<string, unknown>;
	costUsd: (durationSec: number) => number;
};

type AudioResult = AudioBytes & { filename: string } & RawResult;

// Prices from each model's page on fal.ai.
const REQUESTS: Record<ModelId, (params: MusicRequest) => FalRequest> = {
	"elevenlabs/music/v2.5": ({ prompt, vocals }) => ({
		input: { prompt, force_instrumental: !isToggleOn(vocals) },
		// A minute-long MP3 measures a few hundredths over it.
		costUsd: (durationSec) => Math.ceil(Math.round(durationSec) / 60) * 0.6,
	}),
	"google/lyria-3.5": ({ prompt, vocals }) => ({
		input: {
			prompt: isToggleOn(vocals)
				? prompt
				: `${prompt}\n\nInstrumental, no vocals.`,
		},
		costUsd: () => FAL_MUSIC_MODELS["Lyria 3.5"].usdPerRun,
	}),
	"minimax/music-3": ({ prompt, lyrics }) => ({
		input: {
			prompt,
			lyrics: lyrics || "[instrumental]",
			// A ceiling that defaults to 60s, which would cut long cues short.
			duration: 300,
		},
		costUsd: (durationSec) => durationSec * 0.002,
	}),
	"mureka/v9.5": ({ prompt, lyrics }) => ({
		...(lyrics
			? { task: "generate/song", input: { prompt, lyrics } }
			: { task: "generate/instrumental", input: { prompt } }),
		costUsd: () => FAL_MUSIC_MODELS["Mureka 9.5"].usdPerRun,
	}),
};

const Output = z.object({ audio: z.object({ url: z.string() }) });

export class FalMusic
	extends BaseProvider<MusicRequest, AudioResult>
	implements MusicProvider
{
	protected readonly blobConfig = { type: "music", provider: "fal" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateFalKey(this.apiKey);
	}

	protected toFiles({
		data,
		contentType,
		filename,
	}: AudioResult): BundleFile[] {
		return [{ key: "audio", filename, data, contentType }];
	}

	protected async _generate(params: MusicRequest): Promise<AudioResult> {
		const { model } = params;
		const { task, input, costUsd } = REQUESTS[model as ModelId](params);
		const { url } = Output.parse(
			await falSubscribe(this.apiKey, task ? `${model}/${task}` : model, input),
		).audio;
		const audio = await audioOf(
			await fetch(url),
			"fal.ai music download failed",
		);
		const durationSec = await audioDurationSec(audio.data);
		return {
			...audio,
			filename: `output${posix.extname(new URL(url).pathname)}`,
			costUsd: costUsd(durationSec),
			metadata: { durationSec },
		};
	}
}
