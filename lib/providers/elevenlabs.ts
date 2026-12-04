import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import type { AllowedOutputFormats } from "@elevenlabs/elevenlabs-js/api";
import type { BundleFile } from "@/lib/api/bundle-store";
import { BaseProvider, type RawResult } from "./base";
import { validateByProbe } from "./validate";

type AudioResult = { data: ArrayBuffer } & RawResult;

const BITRATE_KBPS = 128;

const OUTPUT_FORMAT =
	`mp3_44100_${BITRATE_KBPS}` as const satisfies AllowedOutputFormats;

/** An estimate from size alone, right for the constant-bitrate MP3 ElevenLabs streams. */
const cbrDurationSec = (data: ArrayBuffer): number =>
	(data.byteLength * 8) / (BITRATE_KBPS * 1000);

/** Reading the account behind the key is the cheapest authenticated call. */
export const validateElevenLabsKey = (apiKey: string) =>
	validateByProbe("https://api.elevenlabs.io/v1/user", {
		headers: { "xi-api-key": apiKey },
	});

/** Shared base for ElevenLabs providers that emit a single audio asset. */
export abstract class BaseElevenLabsAudio<
	TParams extends { durationSeconds?: number },
> extends BaseProvider<TParams, AudioResult> {
	protected readonly client: ElevenLabsClient;

	constructor(private readonly apiKey: string) {
		super();
		this.client = new ElevenLabsClient({ apiKey });
	}

	async validate() {
		return validateElevenLabsKey(this.apiKey);
	}

	protected readonly outputFormat = OUTPUT_FORMAT;

	/** ElevenLabs reports no per-request cost, so each provider prices from its published rate. */
	protected abstract costUsd(durationSec: number): number;

	protected abstract requestStream(
		params: TParams,
	): Promise<ReadableStream<Uint8Array>>;

	protected toFiles(result: AudioResult): BundleFile[] {
		return [
			{
				key: "audio",
				filename: "output.mp3",
				data: result.data,
				contentType: "audio/mpeg",
			},
		];
	}

	protected async _generate(params: TParams) {
		const stream = await this.requestStream(params);
		const data = await new Response(stream).arrayBuffer();
		const durationSec = cbrDurationSec(data);
		return {
			data,
			costUsd: this.costUsd(durationSec),
			metadata: { durationSec },
		};
	}
}
