import uniq from "lodash/uniq";
import uniqBy from "lodash/uniqBy";
import upperFirst from "lodash/upperFirst";
import type { LanguageChoice } from "@/lib/project/language";
import { keysOf } from "@/lib/utils";

/** `fallback` draws the script for a face without it. */
const SCRIPTS: Record<
	"devanagari",
	{ unicodeRange: string; fallback: CaptionFont }
> = {
	devanagari: {
		unicodeRange:
			"U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09",
		fallback: "notoSansDevanagari",
	},
};

type CaptionScript = keyof typeof SCRIPTS;

const LANGUAGE_SCRIPTS: Partial<Record<LanguageChoice, CaptionScript>> = {
	hi: "devanagari",
	mr: "devanagari",
};

type CaptionFontSpec = {
	label: string;
	/** Path stem under `public/fonts`. */
	face: string;
	/** Generic family; sans-serif when unset. */
	fallback?: string;
} & (
	| { weights: "variable"; scripts?: never }
	| {
			/** 400 and 700 when unset. */
			weights?: readonly string[];
			/** Beyond Latin, which every face draws. */
			scripts?: readonly CaptionScript[];
	  }
);

/** Self-hosted so preview and render match; picker order: workhorses first, display faces last, then the Devanagari faces. */
export const CAPTION_FONT_SPECS = {
	inter: { label: "Inter", face: "InterVariable", weights: "variable" },
	montserrat: {
		label: "Montserrat",
		face: "captions/Montserrat",
		weights: "variable",
	},
	poppins: {
		label: "Poppins",
		face: "captions/Poppins",
		scripts: ["devanagari"],
	},
	roboto: { label: "Roboto", face: "captions/Roboto", weights: "variable" },
	jost: { label: "Jost", face: "captions/Jost", weights: "variable" },
	robotoCondensed: {
		label: "Roboto Condensed",
		face: "captions/RobotoCondensed",
		weights: "variable",
	},
	barlowCondensed: {
		label: "Barlow Condensed",
		face: "captions/BarlowCondensed",
	},
	oswald: { label: "Oswald", face: "captions/Oswald", weights: "variable" },
	bebasNeue: {
		label: "Bebas Neue",
		face: "captions/BebasNeue",
		weights: ["400"],
	},
	anton: { label: "Anton", face: "captions/Anton", weights: ["400"] },
	archivoBlack: {
		label: "Archivo Black",
		face: "captions/ArchivoBlack",
		weights: ["400"],
	},
	bangers: {
		label: "Bangers",
		face: "captions/Bangers",
		weights: ["400"],
		fallback: "cursive",
	},
	notoSansDevanagari: {
		label: "Noto Sans Devanagari",
		face: "captions/NotoSansDevanagari",
		scripts: ["devanagari"],
	},
	hind: {
		label: "Hind",
		face: "captions/Hind",
		scripts: ["devanagari"],
	},
	mukta: {
		label: "Mukta",
		face: "captions/Mukta",
		scripts: ["devanagari"],
	},
	baloo2: {
		label: "Baloo 2",
		face: "captions/Baloo2",
		scripts: ["devanagari"],
	},
	teko: {
		label: "Teko",
		face: "captions/Teko",
		scripts: ["devanagari"],
	},
	rozhaOne: {
		label: "Rozha One",
		face: "captions/RozhaOne",
		weights: ["400"],
		scripts: ["devanagari"],
		fallback: "serif",
	},
	kalam: {
		label: "Kalam",
		face: "captions/Kalam",
		scripts: ["devanagari"],
		fallback: "cursive",
	},
} as const satisfies Record<string, CaptionFontSpec>;

export const CAPTION_FONTS = keysOf(CAPTION_FONT_SPECS);

export type CaptionFont = keyof typeof CAPTION_FONT_SPECS;

const specOf = (font: CaptionFont): CaptionFontSpec => CAPTION_FONT_SPECS[font];

export const captionFontLabel = (font: CaptionFont): string =>
	specOf(font).label;

type CaptionFontFile = {
	family: string;
	/** Path under `public/fonts`. */
	file: string;
	weight: string;
	script?: CaptionScript;
};

export function captionFontFiles(font: CaptionFont): CaptionFontFile[] {
	const { label, face, weights = ["400", "700"], scripts = [] } = specOf(font);
	if (weights === "variable")
		return [{ family: label, file: `${face}.woff2`, weight: "100 900" }];
	return [undefined, ...scripts].flatMap((script) =>
		weights.map((weight) => ({
			family: label,
			file: `${face}${script ? `-${upperFirst(script)}` : ""}-${weight}.woff2`,
			weight,
			script,
		})),
	);
}

export const CAPTION_SCRIPTS = keysOf(SCRIPTS);

export const captionFontsDrawing = (script: CaptionScript): CaptionFont[] =>
	CAPTION_FONTS.filter((font) => specOf(font).scripts?.includes(script));

const missingScripts = (font: CaptionFont): CaptionScript[] =>
	CAPTION_SCRIPTS.filter((script) => !specOf(font).scripts?.includes(script));

/** The face, then a bundled face for each script it lacks, so no glyph falls to whatever the machine has. */
export const captionFontStack = (font: CaptionFont): string => {
	const faces = [
		font,
		...missingScripts(font).map((script) => SCRIPTS[script].fallback),
	].map((face) => `"${captionFontLabel(face)}"`);
	return [...faces, specOf(font).fallback ?? "sans-serif"].join(", ");
};

/** Only the script's files: the face itself draws Latin. */
const fallbackFiles = (font: CaptionFont): CaptionFontFile[] =>
	missingScripts(font).flatMap((script) =>
		captionFontFiles(SCRIPTS[script].fallback).filter(
			(file) => file.script === script,
		),
	);

const registered = new Set<string>();

/** Registers each file once it loads, so a failed fetch retries; `url` differs between editor and renderer. */
export async function loadCaptionFonts(
	url: (file: string) => string,
	fonts: readonly CaptionFont[],
): Promise<void> {
	// Faces before fallbacks, so a family's Latin file is added before its ranged ones, which are then tried first.
	const files = uniqBy(
		[...fonts.flatMap(captionFontFiles), ...fonts.flatMap(fallbackFiles)],
		"file",
	).filter(({ file }) => !registered.has(file));
	const faces = await Promise.all(
		files.map(({ family, file, weight, script }) =>
			new FontFace(family, `url(${url(file)})`, {
				weight,
				unicodeRange: script && SCRIPTS[script].unicodeRange,
			}).load(),
		),
	);
	for (const face of faces) document.fonts.add(face);
	for (const { file } of files) registered.add(file);
}

/** The faces the picker offers a project: every face, those drawn in its language's script first. */
export function captionFontsFor(language: LanguageChoice): CaptionFont[] {
	const script = LANGUAGE_SCRIPTS[language];
	return uniq([
		...(script ? captionFontsDrawing(script) : []),
		...CAPTION_FONTS,
	]);
}
