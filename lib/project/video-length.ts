import { TTS_TRAILING_PAUSE_SEC } from "@/lib/connectors/tts/enums";
import { keysOf } from "@/lib/utils";

export const SPEECH_WORDS_PER_MINUTE = 180;

const wordsForSeconds = (sec: number): number =>
	Math.round((sec * SPEECH_WORDS_PER_MINUTE) / 600) * 10;

/** The one rate the app estimates speech with. */
export const estimateSpeechSec = (words: number): number =>
	(words * 60) / SPEECH_WORDS_PER_MINUTE;

export const estimateLineSec = (words: number): number =>
	estimateSpeechSec(words) + TTS_TRAILING_PAUSE_SEC;

type VideoLengthSpec = {
	label: string;
	/** The budget a script is written to, since a writer writes words, not seconds. */
	minWords: number;
	maxWords: number;
	/** The runtime a script's estimate is checked against, which silent footage also fills. */
	minSec: number;
	maxSec: number;
};

const spec = (
	label: string,
	minSec: number,
	maxSec: number,
): VideoLengthSpec => ({
	label,
	minWords: wordsForSeconds(minSec),
	maxWords: wordsForSeconds(maxSec),
	minSec,
	maxSec,
});

export const VIDEO_LENGTH_SPECS = {
	"under-30s": spec("Under 30 sec", 15, 30),
	"under-1m": spec("Under 1 min", 30, 60),
	"1-3m": spec("1-3 min", 60, 180),
	"3-5m": spec("3-5 min", 180, 300),
	"5-10m": spec("5-10 min", 300, 600),
	"10-15m": spec("10-15 min", 600, 900),
	"15-20m": spec("15-20 min", 900, 1200),
	"20-30m": spec("20-30 min", 1200, 1800),
};

export const VIDEO_LENGTH_TARGETS = keysOf(VIDEO_LENGTH_SPECS);

/** `auto` is a choice, not an absence: write to fit the material, on no budget. */
export const VIDEO_LENGTHS = ["auto", ...VIDEO_LENGTH_TARGETS] as const;

export type VideoLength = (typeof VIDEO_LENGTHS)[number];

export const DEFAULT_VIDEO_LENGTH: VideoLength = "auto";

/** The spoken-word budget a length imposes, or nothing when it imposes none. */
export const videoLengthBudget = (
	length: VideoLength,
): VideoLengthSpec | undefined =>
	length === "auto" ? undefined : VIDEO_LENGTH_SPECS[length];

export const videoLengthLabel = (length: VideoLength): string =>
	length === "auto" ? "Auto" : VIDEO_LENGTH_SPECS[length].label;
