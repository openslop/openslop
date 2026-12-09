import { posix } from "node:path";
import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import type { VendorParams } from "@/lib/connectors/models";
import { FAL_SFX_MODELS } from "@/lib/connectors/sfx/fal/models";
import type { SFXGenerateParams } from "@/lib/connectors/types";
import { audioDurationSec } from "../audio-duration";
import { BaseProvider, type RawResult } from "../base";
import { falRun, validateFalKey } from "../fal";
import { type AudioBytes, audioOf } from "../hosted-audio";
import type { SFXProvider } from "../types";

type SFXRequest = VendorParams<SFXGenerateParams>;

type ModelId = (typeof FAL_SFX_MODELS)[keyof typeof FAL_SFX_MODELS]["id"];

type FalSound = {
	input: Record<string, unknown>;
	costUsd: (durationSec: number) => number;
};

type AudioResult = AudioBytes & { filename: string } & RawResult;

const perSecond = (usd: number) => (durationSec: number) => durationSec * usd;

// Prices from fal.ai's pricing API. Mirelo bills each sample, so it is asked for one.
const SOUNDS: Record<ModelId, (params: SFXRequest) => FalSound> = {
	"elevenlabs/sound-effects/v3": ({ prompt, durationSeconds }) => ({
		input: {
			text: prompt,
			duration_seconds: durationSeconds,
			output_format: "mp3_44100_128",
		},
		costUsd: perSecond(0.002),
	}),
	"fal-ai/mmaudio-v2/text-to-audio": ({ prompt, durationSeconds }) => ({
		input: { prompt, duration: durationSeconds },
		costUsd: perSecond(0.001),
	}),
	"mirelo-ai/sfx2.0/text-to-audio": ({ prompt, durationSeconds }) => ({
		input: {
			prompt,
			duration: durationSeconds,
			num_samples: 1,
			upload_audio_format: "mp3",
		},
		costUsd: perSecond(0.01),
	}),
	"fal-ai/stable-audio-3/small/sfx/text-to-audio": ({
		prompt,
		durationSeconds,
	}) => ({
		input: { prompt, duration: durationSeconds, output_format: "mp3" },
		costUsd: () => 0.0206,
	}),
};

const File = z.object({ url: z.string() });

/** Mirelo returns a list of samples; every other model returns the one file. */
const Output = z.object({
	audio: z.union([File, z.tuple([File]).rest(File)]),
});

const urlOf = (data: unknown): string => {
	const { audio } = Output.parse(data);
	return Array.isArray(audio) ? audio[0].url : audio.url;
};

function soundOf(params: SFXRequest): FalSound {
	const entry = Object.values(FAL_SFX_MODELS).find(
		({ id }) => id === params.model,
	);
	if (!entry)
		throw new Error(`fal.ai has no sound effects model "${params.model}"`);
	return SOUNDS[entry.id](params);
}

export class FalSFX
	extends BaseProvider<SFXRequest, AudioResult>
	implements SFXProvider
{
	protected readonly blobConfig = { type: "sfx", provider: "fal" };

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

	protected async _generate(params: SFXRequest): Promise<AudioResult> {
		const { input, costUsd } = soundOf(params);
		const url = urlOf(await falRun(this.apiKey, params.model, input));
		const audio = await audioOf(
			await fetch(url),
			"fal.ai sound effect download",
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
