import { isToggleOn } from "@/lib/canvas/types";
import type { VendorParams } from "@/lib/connectors/models";
import type { FAL_MUSIC_MODELS } from "@/lib/connectors/music/fal/models";
import type { MusicGenerateParams } from "@/lib/connectors/types";
import { BaseFalAudio, type FalAudioRequest } from "../fal-audio";
import type { MusicProvider } from "../types";

type MusicRequest = VendorParams<MusicGenerateParams>;

type ModelId = (typeof FAL_MUSIC_MODELS)[keyof typeof FAL_MUSIC_MODELS]["id"];

// Prices from each model's page on fal.ai.
const REQUESTS: Record<ModelId, (params: MusicRequest) => FalAudioRequest> = {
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
		costUsd: () => 0.1,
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
		costUsd: () => 0.15,
	}),
};

export class FalMusic
	extends BaseFalAudio<MusicRequest>
	implements MusicProvider
{
	protected readonly blobConfig = { type: "music", provider: "fal" };

	protected requestOf(params: MusicRequest) {
		return REQUESTS[params.model as ModelId](params);
	}
}
