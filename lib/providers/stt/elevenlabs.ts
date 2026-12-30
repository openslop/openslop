import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import type { SpeechToTextWordResponseModel } from "@elevenlabs/elevenlabs-js/api";
import type { BundleFile } from "@/lib/api/bundle-store";
import type { TTSLanguage } from "@/lib/connectors/tts/enums";
import { BaseProvider } from "../base";
import { timestampsFile } from "../timestamps-file";
import { trimmedWords, type TimedToken } from "@/lib/captions/word-captions";
import type { RawSTT, STTRequest } from "./base";
import { validateElevenLabsKey } from "../elevenlabs";
import type { STTProvider } from "../types";

/** ElevenLabs reports no per-request cost, so we bill batch Scribe's hourly rate. */
const USD_PER_HOUR = 0.2;

/** Sounds like laughter are not captions, and Scribe times the spacing between words as tokens of its own. */
const isTimedWord = (
	word: SpeechToTextWordResponseModel,
): word is SpeechToTextWordResponseModel & TimedToken =>
	word.type === "word" && word.start !== undefined && word.end !== undefined;

/** Scribe knows Tagalog by its standard form, Filipino. */
const SCRIBE_LANGUAGE_CODES: Partial<Record<TTSLanguage, string>> = {
	tl: "fil",
};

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

	protected async _generate({ mediaUrl, model, language }: STTRequest) {
		const { words, audioDurationSecs } = await this.client.speechToText.convert(
			{
				modelId: model,
				cloudStorageUrl: mediaUrl,
				languageCode: language && (SCRIBE_LANGUAGE_CODES[language] ?? language),
				timestampsGranularity: "word",
				tagAudioEvents: false,
			},
		);
		const textTimestamps = trimmedWords(words.filter(isTimedWord));
		if (audioDurationSecs === undefined)
			throw new Error("ElevenLabs reported no audio duration");
		return {
			textTimestamps,
			costUsd: (audioDurationSecs / 3600) * USD_PER_HOUR,
			metadata: { durationSec: audioDurationSecs },
		};
	}
}
