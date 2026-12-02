import uniq from "lodash/uniq";
import upperFirst from "lodash/upperFirst";
import type { LanguageChoice } from "@/lib/project/language";
import { keysOf } from "@/lib/utils";

type CaptionScript = "latin" | "devanagari";

/** Each non-Latin script's Fontsource subset range and the bundled face that draws it for a face without it. */
const SCRIPTS: Record<
	Exclude<CaptionScript, "latin">,
	{ unicodeRange: string; fallback: CaptionFont }
> = {
	devanagari: {
		unicodeRange:
			"U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09",
		fallback: "notoSansDevanagari",
	},
};

const LANGUAGE_SCRIPTS: Partial<Record<LanguageChoice, CaptionScript>> = {
	hi: "devanagari",
	mr: "devanagari",
};

type CaptionFontFile = {
	/** Path under `public/fonts`. */
	file: string;
	/** A range covers a variable file; a single value covers a static one. */
	weight: string;
	script: CaptionScript;
};

type CaptionFontSpec = {
	label: string;
	/** The generic family for a glyph no bundled face has; sans-serif when unset. */
	fallback?: string;
	files: CaptionFontFile[];
	/** Offered only to projects whose language is written in a script it draws. */
	nativeOnly?: true;
};

const VARIABLE = "100 900";

const variableFile = (face: string): CaptionFontFile => ({
	file: `captions/${face}.woff2`,
	weight: VARIABLE,
	script: "latin",
});

/** One file per script and weight, named `<Face>[-<Script>]-<weight>.woff2`. */
const staticFiles = (
	face: string,
	scripts: readonly CaptionScript[],
	weights: readonly string[] = ["400", "700"],
): CaptionFontFile[] =>
	scripts.flatMap((script) =>
		weights.map((weight) => ({
			file: `captions/${face}${script === "latin" ? "" : `-${upperFirst(script)}`}-${weight}.woff2`,
			weight,
			script,
		})),
	);

const LATIN_DEVANAGARI = ["latin", "devanagari"] as const;

/** Self-hosted so preview and render match; picker order: workhorses first, display faces last, then the Hindi faces. */
export const CAPTION_FONT_SPECS = {
	inter: {
		label: "Inter",
		files: [{ file: "InterVariable.woff2", weight: VARIABLE, script: "latin" }],
	},
	montserrat: {
		label: "Montserrat",
		files: [variableFile("Montserrat")],
	},
	poppins: {
		label: "Poppins",
		files: staticFiles("Poppins", LATIN_DEVANAGARI),
	},
	roboto: {
		label: "Roboto",
		files: [variableFile("Roboto")],
	},
	jost: {
		label: "Jost",
		files: [variableFile("Jost")],
	},
	robotoCondensed: {
		label: "Roboto Condensed",
		files: [variableFile("RobotoCondensed")],
	},
	barlowCondensed: {
		label: "Barlow Condensed",
		files: staticFiles("BarlowCondensed", ["latin"]),
	},
	oswald: {
		label: "Oswald",
		files: [variableFile("Oswald")],
	},
	bebasNeue: {
		label: "Bebas Neue",
		files: staticFiles("BebasNeue", ["latin"], ["400"]),
	},
	anton: {
		label: "Anton",
		files: staticFiles("Anton", ["latin"], ["400"]),
	},
	archivoBlack: {
		label: "Archivo Black",
		files: staticFiles("ArchivoBlack", ["latin"], ["400"]),
	},
	bangers: {
		label: "Bangers",
		fallback: "cursive",
		files: staticFiles("Bangers", ["latin"], ["400"]),
	},
	notoSansDevanagari: {
		label: "Noto Sans Devanagari",
		files: staticFiles("NotoSansDevanagari", LATIN_DEVANAGARI),
		nativeOnly: true,
	},
	hind: {
		label: "Hind",
		files: staticFiles("Hind", LATIN_DEVANAGARI),
		nativeOnly: true,
	},
	mukta: {
		label: "Mukta",
		files: staticFiles("Mukta", LATIN_DEVANAGARI),
		nativeOnly: true,
	},
	baloo2: {
		label: "Baloo 2",
		files: staticFiles("Baloo2", LATIN_DEVANAGARI),
		nativeOnly: true,
	},
	teko: {
		label: "Teko",
		files: staticFiles("Teko", LATIN_DEVANAGARI),
		nativeOnly: true,
	},
	rozhaOne: {
		label: "Rozha One",
		fallback: "serif",
		files: staticFiles("RozhaOne", LATIN_DEVANAGARI, ["400"]),
		nativeOnly: true,
	},
	kalam: {
		label: "Kalam",
		fallback: "cursive",
		files: staticFiles("Kalam", LATIN_DEVANAGARI),
		nativeOnly: true,
	},
} as const satisfies Record<string, CaptionFontSpec>;

export const CAPTION_FONTS = keysOf(CAPTION_FONT_SPECS);

export type CaptionFont = keyof typeof CAPTION_FONT_SPECS;

const specOf = (font: CaptionFont): CaptionFontSpec => CAPTION_FONT_SPECS[font];

export const captionFontLabel = (font: CaptionFont): string =>
	specOf(font).label;

const coversScript = (font: CaptionFont, script: CaptionScript) =>
	specOf(font).files.some((file) => file.script === script);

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
			const { label, files } = specOf(font);
			const faces = await Promise.all(
				files.map(({ file, weight, script }) =>
					new FontFace(label, `url(${url(file)})`, {
						weight,
						// A Latin file carries no range, so it stays the family's catch-all.
						unicodeRange:
							script === "latin" ? undefined : SCRIPTS[script].unicodeRange,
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
