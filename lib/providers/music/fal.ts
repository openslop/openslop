import { isToggleOn } from "@/lib/canvas/types";
import type { VendorParams } from "@/lib/connectors/models";
import { FAL_MUSIC_MODELS } from "@/lib/connectors/music/fal/models";
import type { MusicGenerateParams } from "@/lib/connectors/types";
import { falModel } from "../fal";
import { BaseFalAudio, type FalAudioRequest } from "../fal-audio";
import type { MusicProvider } from "../types";

type MusicRequest = VendorParams<MusicGenerateParams>;

type ModelId = (typeof FAL_MUSIC_MODELS)[keyof typeof FAL_MUSIC_MODELS]["id"];

const MINIMAX_MAX_SEC = 300;

// Prices from each model's page on fal.ai.
const REQUESTS: Record<ModelId, (params: MusicRequest) => FalAudioRequest> = {
	"elevenlabs/music/v2.5": ({ prompt, vocals, durationSeconds }) => ({
		input: {
			prompt,
			music_length_ms:
				durationSeconds != null
					? Math.round(durationSeconds * 1000)
					: undefined,
			force_instrumental: !isToggleOn(vocals),
			output_format: "mp3_44100_128",
		},
		// An MP3 runs a few hundredths over the length asked for.
		costUsd: (durationSec) => Math.ceil(Math.round(durationSec) / 60) * 0.6,
	}),
	"google/lyria-3.5": ({ prompt, vocals }) => ({
		input: {
			prompt: isToggleOn(vocals)
				? prompt
				: `${prompt}\n\nInstrumental, no vocals.`,
		},
		costUsd: () => 0.1,
	}),
	"minimax/music-3": ({ prompt, lyrics, durationSeconds }) => ({
		input: {
			prompt,
			lyrics: lyrics || "[instrumental]",
			// fal reads duration as a ceiling that defaults to 60s, which would cut long cues short.
			duration: durationSeconds ?? MINIMAX_MAX_SEC,
		},
		costUsd: (durationSec) => durationSec * 0.002,
	}),
	"mureka/v9.5": ({ prompt, lyrics }) => ({
		...(lyrics
			? { task: "generate/song", input: { prompt, lyrics } }
			: { task: "generate/instrumental", input: { prompt } }),
		costUsd: () => 0.15,
	}),
};

export class FalMusic
	extends BaseFalAudio<MusicRequest>
	implements MusicProvider
{
	protected readonly blobConfig = { type: "music", provider: "fal" };

	protected requestOf(params: MusicRequest) {
		return REQUESTS[falModel(FAL_MUSIC_MODELS, params.model).id](params);
	}
}
