import uniq from "lodash/uniq";
import upperFirst from "lodash/upperFirst";
import type { LanguageChoice } from "@/lib/project/language";
import { keysOf } from "@/lib/utils";

/** Each script beyond Latin: its Fontsource subset range and the bundled face that draws it for a face without it. */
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
	/** One variable file, or one static file per weight; 400 and 700 when unset. */
	weights?: "variable" | readonly string[];
	/** Scripts drawn beyond Latin, which every face has. */
	scripts?: readonly CaptionScript[];
	/** The generic family for a glyph no bundled face has; sans-serif when unset. */
	fallback?: string;
	/** Offered only to projects whose language is written in a script it draws. */
	nativeOnly?: true;
};

/** Self-hosted so preview and render match; picker order: workhorses first, display faces last, then the Hindi faces. */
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
		nativeOnly: true,
	},
	hind: {
		label: "Hind",
		face: "captions/Hind",
		scripts: ["devanagari"],
		nativeOnly: true,
	},
	mukta: {
		label: "Mukta",
		face: "captions/Mukta",
		scripts: ["devanagari"],
		nativeOnly: true,
	},
	baloo2: {
		label: "Baloo 2",
		face: "captions/Baloo2",
		scripts: ["devanagari"],
		nativeOnly: true,
	},
	teko: {
		label: "Teko",
		face: "captions/Teko",
		scripts: ["devanagari"],
		nativeOnly: true,
	},
	rozhaOne: {
		label: "Rozha One",
		face: "captions/RozhaOne",
		weights: ["400"],
		scripts: ["devanagari"],
		fallback: "serif",
		nativeOnly: true,
	},
	kalam: {
		label: "Kalam",
		face: "captions/Kalam",
		scripts: ["devanagari"],
		fallback: "cursive",
		nativeOnly: true,
	},
} as const satisfies Record<string, CaptionFontSpec>;

export const CAPTION_FONTS = keysOf(CAPTION_FONT_SPECS);

export type CaptionFont = keyof typeof CAPTION_FONT_SPECS;

const specOf = (font: CaptionFont): CaptionFontSpec => CAPTION_FONT_SPECS[font];

export const captionFontLabel = (font: CaptionFont): string =>
	specOf(font).label;

type CaptionFontFile = {
	/** Path under `public/fonts`. */
	file: string;
	weight: string;
	unicodeRange?: string;
};

/** Named `<face>.woff2` when variable, else `<face>[-<Script>]-<weight>.woff2`; only the Latin file has no range, so it stays the family's catch-all. */
export function captionFontFiles(font: CaptionFont): CaptionFontFile[] {
	const { face, weights = ["400", "700"], scripts = [] } = specOf(font);
	if (weights === "variable")
		return [{ file: `${face}.woff2`, weight: "100 900" }];
	return [undefined, ...scripts].flatMap((script) =>
		weights.map((weight) => ({
			file: `${face}${script ? `-${upperFirst(script)}` : ""}-${weight}.woff2`,
			weight,
			unicodeRange: script && SCRIPTS[script].unicodeRange,
		})),
	);
}

const coversScript = (font: CaptionFont, script: CaptionScript) =>
	specOf(font).scripts?.includes(script) ?? false;

const fallbackFonts = (font: CaptionFont): CaptionFont[] =>
	keysOf(SCRIPTS)
		.filter((script) => !coversScript(font, script))
		.map((script) => SCRIPTS[script].fallback);

/** The face, then a bundled face for each script it lacks, so no glyph falls to whatever the machine has. */
export const captionFontStack = (font: CaptionFont): string => {
	const faces = [font, ...fallbackFonts(font)].map(
		(face) => `"${captionFontLabel(face)}"`,
	);
	return [...faces, specOf(font).fallback ?? "sans-serif"].join(", ");
};

const registered = new Set<CaptionFont>();

/** Registers faces and their fallbacks, each once it loads so a failed fetch retries; `url` differs between editor and renderer. */
export function loadCaptionFonts(
	url: (file: string) => string,
	fonts: readonly CaptionFont[],
): Promise<void> {
	const pending = uniq(fonts.flatMap((font) => [font, ...fallbackFonts(font)]))
		.filter((font) => !registered.has(font))
		.map(async (font) => {
			const faces = await Promise.all(
				captionFontFiles(font).map(({ file, weight, unicodeRange }) =>
					new FontFace(captionFontLabel(font), `url(${url(file)})`, {
						weight,
						unicodeRange,
					}).load(),
				),
			);
			// A face added later is tried first for the characters its range covers.
			for (const face of faces) document.fonts.add(face);
			registered.add(font);
		});

	return Promise.all(pending).then(() => undefined);
}

/** The faces drawn in the language's own script, or none when it needs no bundled script of its own. */
export function nativeCaptionFonts(language: LanguageChoice): CaptionFont[] {
	const script = LANGUAGE_SCRIPTS[language];
	return script
		? CAPTION_FONTS.filter((font) => coversScript(font, script))
		: [];
}

/** The faces the picker offers a project: its own script's faces first, then the rest open to every project. */
export const captionFontsFor = (language: LanguageChoice): CaptionFont[] =>
	uniq([
		...nativeCaptionFonts(language),
		...CAPTION_FONTS.filter((font) => !specOf(font).nativeOnly),
	]);
