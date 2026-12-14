import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import type { BundleFile } from "@/lib/api/bundle-store";
import { BaseProvider } from "../base";
import { timestampsFile } from "../timestamps-file";
import type { RawSTT, STTRequest } from "./base";
import { scribeWords } from "./scribe";
import { validateElevenLabsKey } from "../elevenlabs";
import type { STTProvider } from "../types";

/** ElevenLabs reports no per-request cost, so we bill batch Scribe's hourly rate. */
const USD_PER_HOUR = 0.2;

export class ElevenLabsSTT
	extends BaseProvider<STTRequest, RawSTT>
	implements STTProvider
{
	protected readonly blobConfig = {
		type: "stt",
		provider: "elevenlabs",
	};
	private readonly client: ElevenLabsClient;

	constructor(private readonly apiKey: string) {
		super();
		this.client = new ElevenLabsClient({ apiKey });
	}

	async validate() {
		return validateElevenLabsKey(this.apiKey);
	}

	protected toFiles(result: RawSTT): BundleFile[] {
		return [timestampsFile(result.textTimestamps)];
	}

	protected async _generate({ mediaUrl, model }: STTRequest) {
		const { words, audioDurationSecs } = await this.client.speechToText.convert(
			{
				modelId: model,
				cloudStorageUrl: mediaUrl,
				timestampsGranularity: "word",
				tagAudioEvents: false,
			},
		);
		const textTimestamps = scribeWords(words);
		if (audioDurationSecs === undefined)
			throw new Error("ElevenLabs reported no audio duration");
		return {
			textTimestamps,
			costUsd: (audioDurationSecs / 3600) * USD_PER_HOUR,
			metadata: { durationSec: audioDurationSecs },
		};
	}
}
