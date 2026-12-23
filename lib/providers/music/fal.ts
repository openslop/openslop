import { posix } from "node:path";
import { z } from "zod";
import type { BundleFile } from "@/lib/api/bundle-store";
import { isToggleOn } from "@/lib/canvas/types";
import type { VendorParams } from "@/lib/connectors/models";
import { FAL_MUSIC_MODELS } from "@/lib/connectors/music/fal/models";
import type { MusicGenerateParams } from "@/lib/connectors/types";
import { audioDurationSec } from "../audio-duration";
import { BaseProvider, type RawResult } from "../base";
import { falSubscribe, validateFalKey } from "../fal";
import { type AudioBytes, audioOf } from "../hosted-audio";
import type { MusicProvider } from "../types";

type MusicRequest = VendorParams<MusicGenerateParams>;

type ModelId = (typeof FAL_MUSIC_MODELS)[keyof typeof FAL_MUSIC_MODELS]["id"];

/** A song's prompt keeps its lyrics after `Lyrics:`; `style` is what comes before. */
type Cue = { prompt: string; durationSec?: number } & (
	| { kind: "instrumental" }
	| { kind: "lyrics"; style: string; lyrics: string }
	| { kind: "description" }
);

type FalRequest = {
	endpoint: string;
	input: Record<string, unknown>;
	costUsd: (durationSec: number) => number;
};

type AudioResult = AudioBytes & { filename: string } & RawResult;

const LYRICS = /\bLyrics:\s*/i;

const MINIMAX_MAX_SEC = 300;

function cueOf(params: MusicRequest): Cue {
	const { prompt, durationSeconds: durationSec } = params;
	if (!isToggleOn(params.lyrics))
		return { kind: "instrumental", prompt, durationSec };
	const [style, ...sung] = prompt.split(LYRICS);
	const lyrics = sung.join("Lyrics: ").trim();
	if (!lyrics) return { kind: "description", prompt, durationSec };
	return { kind: "lyrics", prompt, durationSec, style: style.trim(), lyrics };
}

const perTrack = (usd: number) => () => usd;

// Prices from each model's page on fal.ai.
const REQUESTS: Record<ModelId, (cue: Cue) => FalRequest> = {
	"elevenlabs/music/v2.5": (cue) => ({
		endpoint: "elevenlabs/music/v2.5",
		input: {
			prompt: cue.prompt,
			music_length_ms:
				cue.durationSec != null
					? Math.round(cue.durationSec * 1000)
					: undefined,
			force_instrumental: cue.kind === "instrumental",
			output_format: "mp3_44100_128",
		},
		costUsd: (durationSec) => Math.ceil(durationSec / 60) * 0.6,
	}),
	"google/lyria-3.5": (cue) => ({
		endpoint: "google/lyria-3.5",
		input: {
			prompt:
				cue.kind === "instrumental"
					? `${cue.prompt}\n\nInstrumental, no vocals.`
					: cue.prompt,
		},
		costUsd: perTrack(0.1),
	}),
	"minimax/music-3": (cue) => {
		if (cue.kind === "description")
			throw new Error(
				"MiniMax Music 3 sings only written lyrics: end the prompt with Lyrics: and every line to sing",
			);
		return {
			endpoint: "minimax/music-3",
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
					endpoint: "mureka/v9.5/generate/instrumental",
					input: { prompt: cue.prompt },
					costUsd: perTrack(0.15),
				};
			case "lyrics":
				return {
					endpoint: "mureka/v9.5/generate/song",
					input: { prompt: cue.style, lyrics: cue.lyrics },
					costUsd: perTrack(0.15),
				};
			case "description":
				return {
					endpoint: "mureka/v9.5/generate/song",
					input: { prompt: cue.prompt },
					costUsd: perTrack(0.5),
				};
		}
	},
};

const Output = z.object({ audio: z.object({ url: z.string() }) });

function requestOf(params: MusicRequest): FalRequest {
	const entry = Object.values(FAL_MUSIC_MODELS).find(
		({ id }) => id === params.model,
	);
	if (!entry) throw new Error(`fal.ai has no music model "${params.model}"`);
	return REQUESTS[entry.id](cueOf(params));
}

export class FalMusic
	extends BaseProvider<MusicRequest, AudioResult>
	implements MusicProvider
{
	protected readonly blobConfig = { type: "music", provider: "fal" };

	constructor(private readonly apiKey: string) {
		super();
	}

	async validate() {
		return validateFalKey(this.apiKey);
	}

	protected toFiles({
		data,
		contentType,
		filename,
	}: AudioResult): BundleFile[] {
		return [{ key: "audio", filename, data, contentType }];
	}

	protected async _generate(params: MusicRequest): Promise<AudioResult> {
		const { endpoint, input, costUsd } = requestOf(params);
		const { url } = Output.parse(
			await falSubscribe(this.apiKey, endpoint, input),
		).audio;
		const audio = await audioOf(await fetch(url), "fal.ai music download");
		const durationSec = await audioDurationSec(audio.data);
		return {
			...audio,
			filename: `output${posix.extname(new URL(url).pathname)}`,
			costUsd: costUsd(durationSec),
			metadata: { durationSec },
		};
	}
}
