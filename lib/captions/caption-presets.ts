import type { Caption } from "@remotion/captions";
import { keysOf } from "@/lib/utils";
import {
	DEFAULT_CAPTION_STYLE,
	type CaptionStyle,
	type CaptionTextStyle,
} from "./caption-style";

type LabeledStyle = {
	label: string;
	style: CaptionStyle;
};

export type CaptionPreset = LabeledStyle & { key: CaptionPresetKey };

const preset = (label: string, style: Partial<CaptionStyle>): LabeledStyle => ({
	label,
	style: { ...DEFAULT_CAPTION_STYLE, ...style },
});

const textStyle = (style: Partial<CaptionTextStyle>): CaptionTextStyle => ({
	...DEFAULT_CAPTION_STYLE.base,
	...style,
});

const PRESETS = {
	classic: preset("Classic", {}),
	karaoke: preset("Karaoke", {
		font: "bangers",
		fontSize: 62,
		casing: "upper",
		base: textStyle({ bold: false }),
		activeWord: textStyle({ fill: "#6DC7C8", bold: false }),
	}),
	pop: preset("Pop", {
		font: "montserrat",
		activeWord: textStyle({ fill: "#ffe14d" }),
		alignY: "middle",
		base: textStyle({ bold: false }),
	}),
	boxed: preset("Boxed", {
		font: "oswald",
		casing: "upper",
		activeWord: textStyle({ background: "#FE2953" }),
	}),
	spotlight: preset("Spotlight", {}),
	neon: preset("Neon", {
		font: "bebasNeue",
		fontSize: 80,
		casing: "upper",
		lineMs: 0,
		alignY: "middle",
		base: textStyle({ border: null }),
		activeWord: textStyle({
			fill: "#c77dff",
			italic: true,
			bold: false,
			border: { width: 40, color: "#000000" },
		}),
	}),
};

export type CaptionPresetKey = keyof typeof PRESETS;

export const CAPTION_PRESET_KEYS = keysOf(PRESETS);

export const CAPTION_PRESETS: readonly CaptionPreset[] =
	CAPTION_PRESET_KEYS.map((key) => ({ key, ...PRESETS[key] }));

export const captionPresetStyle = (key: CaptionPresetKey): CaptionStyle =>
	PRESETS[key].style;

export const captionPresetLabel = (key: CaptionPresetKey): string =>
	PRESETS[key].label;

export const SAMPLE_WORD_MS = 420;

const sampleCaptions = (sentence: string): Caption[] =>
	sentence.split(" ").map((word, index) => ({
		text: word,
		startMs: index * SAMPLE_WORD_MS,
		endMs: (index + 1) * SAMPLE_WORD_MS,
		timestampMs: null,
		confidence: null,
	}));

/** Stand-in speech for the panel preview. */
export const CAPTION_SAMPLE = sampleCaptions(
	"Style your captions exactly how you like them",
);

/** Stand-in speech for the preset thumbnails. */
export const CAPTION_THUMBNAIL_SAMPLE = sampleCaptions("Look at this");
