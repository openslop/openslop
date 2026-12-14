import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { BaseProvider } from "../base";
import { mediaDurationSec } from "../audio-duration";
import { falRun, validateFalKey } from "../fal";
import { timestampsFile } from "../timestamps-file";
import type { STTProvider } from "../types";
import type { RawSTT, STTRequest } from "./base";
import { scribeWords } from "./scribe";

/** fal reports no per-request cost and bills Scribe v2 by the minute of audio. */
const USD_PER_MINUTE = 0.008;

const Transcript = z.object({
	words: z.array(
		z.object({
			text: z.string(),
			type: z.string(),
			start: z.number().nullish(),
			end: z.number().nullish(),
		}),
	),
});

export class FalSTT
	extends BaseProvider<STTRequest, RawSTT>
	implements STTProvider
{
	protected readonly blobConfig = { type: "stt", provider: "fal" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateFalKey(this.apiKey);
	}

	protected toFiles(result: RawSTT): BundleFile[] {
		return [timestampsFile(result.textTimestamps)];
	}

	protected async _generate({ mediaUrl, model }: STTRequest) {
		// fal's Scribe answers without the audio's length; measuring first fails a bad clip before fal bills
		const durationSec = await mediaDurationSec(mediaUrl);
		const output = await falRun(this.apiKey, model, {
			audio_url: mediaUrl,
			tag_audio_events: false,
			diarize: false,
		});
		return {
			textTimestamps: scribeWords(Transcript.parse(output).words),
			costUsd: (durationSec / 60) * USD_PER_MINUTE,
			metadata: { durationSec },
		};
	}
}
