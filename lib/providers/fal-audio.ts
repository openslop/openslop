import { posix } from "node:path";
import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { audioDurationSec } from "./audio-duration";
import { BaseProvider, type RawResult } from "./base";
import { falSubscribe, validateFalKey } from "./fal";
import { type AudioBytes, audioOf } from "./hosted-audio";

type AudioResult = AudioBytes & { filename: string } & RawResult;

export type FalAudioRequest = {
	/** The model's endpoint for this request, when it has more than one. */
	task?: string;
	input: Record<string, unknown>;
	costUsd: (durationSec: number) => number;
};

const AudioFile = z.object({ url: z.string() });

/** Some models answer with a list of samples, the others with the one file. */
const Output = z.object({
	audio: z.union([
		AudioFile,
		z
			.array(AudioFile)
			.nonempty()
			.transform(([first]) => first),
	]),
});

/** Shared base for fal.ai providers that make a single audio asset. */
export abstract class BaseFalAudio<
	TParams extends { model: string },
> extends BaseProvider<TParams, AudioResult> {
	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateFalKey(this.apiKey);
	}

	protected abstract requestOf(params: TParams): FalAudioRequest;

	protected toFiles({
		data,
		contentType,
		filename,
	}: AudioResult): BundleFile[] {
		return [{ key: "audio", filename, data, contentType }];
	}

	protected async _generate(params: TParams): Promise<AudioResult> {
		const { task, input, costUsd } = this.requestOf(params);
		const endpoint = task ? `${params.model}/${task}` : params.model;
		const { url } = Output.parse(
			await falSubscribe(this.apiKey, endpoint, input),
		).audio;
		const audio = await audioOf(await fetch(url), "fal.ai audio download");
		const durationSec = await audioDurationSec(audio.data);
		return {
			...audio,
			filename: `output${posix.extname(new URL(url).pathname)}`,
			costUsd: costUsd(durationSec),
			metadata: { durationSec },
		};
	}
}
