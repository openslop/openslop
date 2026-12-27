import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { audioDurationSec } from "../audio-duration";
import { BaseProvider } from "../base";
import { falRun, validateFalKey } from "../fal";
import { timestampsFile } from "../timestamps-file";
import type { STTProvider } from "../types";
import type { RawSTT, STTRequest } from "./base";
import { ScribeToken, scribeWords } from "./scribe";

/** fal reports no per-request cost and bills Scribe v2 by the minute of audio. */
const USD_PER_MINUTE = 0.008;

const Transcript = z.object({ words: z.array(ScribeToken) });

/** The clip's sound alone, copied as it is: fal's Scribe takes no video. */
async function soundOf(url: string): Promise<ArrayBuffer> {
	const mb = await import("mediabunny");
	const input = new mb.Input({
		source: new mb.UrlSource(url),
		formats: mb.ALL_FORMATS,
	});
	try {
		const target = new mb.BufferTarget();
		const conversion = await mb.Conversion.init({
			input,
			output: new mb.Output({ format: new mb.Mp4OutputFormat(), target }),
			video: { discard: true },
		});
		await conversion.execute();
		if (!target.buffer) throw new Error("The clip gave no sound");
		return target.buffer;
	} finally {
		input.dispose();
	}
}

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
		const sound = await soundOf(mediaUrl);
		const durationSec = await audioDurationSec(sound);
		const output = await falRun(this.apiKey, model, {
			audio_url: new File([sound], "sound.m4a", { type: "audio/mp4" }),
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
