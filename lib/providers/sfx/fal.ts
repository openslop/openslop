import type { VendorParams } from "@/lib/connectors/models";
import { FAL_SFX_MODELS } from "@/lib/connectors/sfx/fal/models";
import type { SFXGenerateParams } from "@/lib/connectors/types";
import { falModel } from "../fal";
import { BaseFalAudio, type FalAudioRequest } from "../fal-audio";
import type { SFXProvider } from "../types";

type SFXRequest = VendorParams<SFXGenerateParams>;

type ModelId = (typeof FAL_SFX_MODELS)[keyof typeof FAL_SFX_MODELS]["id"];

// Prices from fal.ai's pricing API. Mirelo bills each sample, so it is asked for one.
const REQUESTS: Record<ModelId, (params: SFXRequest) => FalAudioRequest> = {
	"elevenlabs/sound-effects/v3": ({ prompt, durationSeconds }) => ({
		input: {
			text: prompt,
			duration_seconds: durationSeconds,
			output_format: "mp3_44100_128",
		},
		costUsd: (durationSec) => durationSec * 0.002,
	}),
	"fal-ai/mmaudio-v2/text-to-audio": ({ prompt, durationSeconds }) => ({
		input: { prompt, duration: durationSeconds },
		costUsd: (durationSec) => durationSec * 0.001,
	}),
	"mirelo-ai/sfx2.0/text-to-audio": ({ prompt, durationSeconds }) => ({
		input: {
			prompt,
			duration: durationSeconds,
			num_samples: 1,
			upload_audio_format: "mp3",
		},
		costUsd: (durationSec) => durationSec * 0.015,
	}),
	"fal-ai/stable-audio-3/small/sfx/text-to-audio": ({
		prompt,
		durationSeconds,
	}) => ({
		input: { prompt, duration: durationSeconds, output_format: "mp3" },
		costUsd: () => 0.0206,
	}),
};

export class FalSFX extends BaseFalAudio<SFXRequest> implements SFXProvider {
	protected readonly blobConfig = { type: "sfx", provider: "fal" };

	protected requestOf(params: SFXRequest) {
		return REQUESTS[falModel(FAL_SFX_MODELS, params.model).id](params);
	}
}
