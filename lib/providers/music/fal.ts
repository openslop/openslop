import { isToggleOn } from "@/lib/canvas/types";
import type { VendorParams } from "@/lib/connectors/models";
import { FAL_MUSIC_MODELS } from "@/lib/connectors/music/fal/models";
import type { MusicGenerateParams } from "@/lib/connectors/types";
import { falModel } from "../fal";
import { BaseFalAudio, type FalAudioRequest } from "../fal-audio";
import type { MusicProvider } from "../types";

type MusicRequest = VendorParams<MusicGenerateParams>;

type ModelId = (typeof FAL_MUSIC_MODELS)[keyof typeof FAL_MUSIC_MODELS]["id"];

/** A song's prompt keeps its lyrics after `Lyrics:`; `style` is what comes before. */
type Cue = { prompt: string; durationSec?: number } & (
	| { kind: "instrumental" }
	| { kind: "lyrics"; style: string; lyrics: string }
	| { kind: "description" }
);

const WRITTEN_SONG = /^([\s\S]*?)\bLyrics:\s*(\S[\s\S]*)$/i;

const MINIMAX_MAX_SEC = 300;

function cueOf(params: MusicRequest): Cue {
	const { prompt, durationSeconds: durationSec } = params;
	if (!isToggleOn(params.lyrics))
		return { kind: "instrumental", prompt, durationSec };
	const song = WRITTEN_SONG.exec(prompt);
	if (!song) return { kind: "description", prompt, durationSec };
	const [, style, lyrics] = song;
	return {
		kind: "lyrics",
		prompt,
		durationSec,
		style: style.trim(),
		lyrics: lyrics.trim(),
	};
}

// Prices from each model's page on fal.ai.
const REQUESTS: Record<ModelId, (cue: Cue) => FalAudioRequest> = {
	"elevenlabs/music/v2.5": (cue) => ({
		input: {
			prompt: cue.prompt,
			music_length_ms:
				cue.durationSec != null
					? Math.round(cue.durationSec * 1000)
					: undefined,
			force_instrumental: cue.kind === "instrumental",
			output_format: "mp3_44100_128",
		},
		// An MP3 runs a few hundredths over the length asked for.
		costUsd: (durationSec) => Math.ceil(Math.round(durationSec) / 60) * 0.6,
	}),
	"google/lyria-3.5": (cue) => ({
		input: {
			prompt:
				cue.kind === "instrumental"
					? `${cue.prompt}\n\nInstrumental, no vocals.`
					: cue.prompt,
		},
		costUsd: () => 0.1,
	}),
	"minimax/music-3": (cue) => {
		if (cue.kind === "description")
			throw new Error(
				"MiniMax Music 3 sings only written lyrics: end the prompt with Lyrics: and every line to sing",
			);
		return {
			input: {
				...(cue.kind === "lyrics"
					? { prompt: cue.style, lyrics: cue.lyrics }
					: { prompt: cue.prompt, lyrics: "[instrumental]" }),
				// fal reads duration as a ceiling that defaults to 60s, which would cut long cues short.
				duration: cue.durationSec ?? MINIMAX_MAX_SEC,
			},
			costUsd: (durationSec) => durationSec * 0.002,
		};
	},
	"mureka/v9.5": (cue) => {
		switch (cue.kind) {
			case "instrumental":
				return {
					task: "generate/instrumental",
					input: { prompt: cue.prompt },
					costUsd: () => 0.15,
				};
			case "lyrics":
				return {
					task: "generate/song",
					input: { prompt: cue.style, lyrics: cue.lyrics },
					costUsd: () => 0.15,
				};
			case "description":
				return {
					task: "generate/song",
					input: { prompt: cue.prompt },
					costUsd: () => 0.5,
				};
		}
	},
};

export class FalMusic
	extends BaseFalAudio<MusicRequest>
	implements MusicProvider
{
	protected readonly blobConfig = { type: "music", provider: "fal" };

	protected requestOf(params: MusicRequest) {
		const { id } = falModel(FAL_MUSIC_MODELS, params.model);
		return REQUESTS[id](cueOf(params));
	}
}
