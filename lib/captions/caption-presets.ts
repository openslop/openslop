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
		font: "Bangers",
		fontSize: 62,
		casing: "upper",
		base: textStyle({ bold: false }),
		activeWord: textStyle({ fill: "#6DC7C8", bold: false }),
	}),
	pop: preset("Pop", {
		font: "Montserrat",
		activeWord: textStyle({ fill: "#ffe14d" }),
		alignY: "middle",
		base: textStyle({ bold: false }),
	}),
	boxed: preset("Boxed", {
		font: "Oswald",
		casing: "upper",
		activeWord: textStyle({ background: "#FE2953" }),
	}),
	neon: preset("Neon", {
		font: "Bebas Neue",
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
