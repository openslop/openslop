import uniq from "lodash/uniq";
import upperFirst from "lodash/upperFirst";
import type { LanguageChoice } from "@/lib/project/language";
import { keysOf } from "@/lib/utils";

export type CaptionScript = "latin" | "devanagari";

/** Fontsource's subset ranges; a Latin file carries none, so it stays the family's catch-all. */
const UNICODE_RANGES: Record<CaptionScript, string | undefined> = {
	latin: undefined,
	devanagari:
		"U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09",
};

const LANGUAGE_SCRIPTS: Partial<Record<LanguageChoice, CaptionScript>> = {
	hi: "devanagari",
	mr: "devanagari",
};

/**
 * The caption faces, self-hosted so the editor preview and the exported render
 * draw with the same glyphs. Each entry names a real font family, so one
 * `font-family` value works in both once the files are loaded — the editor
 * registers them in `app/components/canvas/caption-fonts.tsx`, the renderer in
 * `remotion/components/active-caption-font.tsx`.
 */
export type CaptionFontFile = {
	/** Path under `public/fonts`. */
	file: string;
	/** A range covers a variable font; a single value covers a static cut. */
	weight: string;
	script: CaptionScript;
};

export type CaptionFontSpec = {
	label: string;
	fallback: string;
	files: CaptionFontFile[];
	/** The script whose projects the picker offers the face in; Latin when unset. */
	offeredFor?: CaptionScript;
};

const VARIABLE = "100 900";

const latin = (file: string, weight = VARIABLE): CaptionFontFile => ({
	file: `captions/${file}.woff2`,
	weight,
	script: "latin",
});

/** A static face cut per script and weight, named `<Face>[-<Script>]-<weight>.woff2`. */
const cuts = (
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

const HINDI = ["latin", "devanagari"] as const;

/** Ordered as the picker lists them: workhorses first, display faces last, then the Hindi faces. */
export const CAPTION_FONT_SPECS = {
	inter: {
		label: "Inter",
		fallback: "sans-serif",
		files: [{ file: "InterVariable.woff2", weight: VARIABLE, script: "latin" }],
	},
	montserrat: {
		label: "Montserrat",
		fallback: "sans-serif",
		files: [latin("Montserrat")],
	},
	poppins: {
		label: "Poppins",
		fallback: "sans-serif",
		files: cuts("Poppins", HINDI),
	},
	roboto: {
		label: "Roboto",
		fallback: "sans-serif",
		files: [latin("Roboto")],
	},
	jost: {
		label: "Jost",
		fallback: "sans-serif",
		files: [latin("Jost")],
	},
	robotoCondensed: {
		label: "Roboto Condensed",
		fallback: "sans-serif",
		files: [latin("RobotoCondensed")],
	},
	barlowCondensed: {
		label: "Barlow Condensed",
		fallback: "sans-serif",
		files: cuts("BarlowCondensed", ["latin"]),
	},
	oswald: {
		label: "Oswald",
		fallback: "sans-serif",
		files: [latin("Oswald")],
	},
	bebasNeue: {
		label: "Bebas Neue",
		fallback: "sans-serif",
		files: cuts("BebasNeue", ["latin"], ["400"]),
	},
	anton: {
		label: "Anton",
		fallback: "sans-serif",
		files: cuts("Anton", ["latin"], ["400"]),
	},
	archivoBlack: {
		label: "Archivo Black",
		fallback: "sans-serif",
		files: cuts("ArchivoBlack", ["latin"], ["400"]),
	},
	bangers: {
		label: "Bangers",
		fallback: "cursive",
		files: cuts("Bangers", ["latin"], ["400"]),
	},
	notoSansDevanagari: {
		label: "Noto Sans Devanagari",
		fallback: "sans-serif",
		files: cuts("NotoSansDevanagari", HINDI),
		offeredFor: "devanagari",
	},
	hind: {
		label: "Hind",
		fallback: "sans-serif",
		files: cuts("Hind", HINDI),
		offeredFor: "devanagari",
	},
	mukta: {
		label: "Mukta",
		fallback: "sans-serif",
		files: cuts("Mukta", HINDI),
		offeredFor: "devanagari",
	},
	baloo2: {
		label: "Baloo 2",
		fallback: "sans-serif",
		files: cuts("Baloo2", HINDI),
		offeredFor: "devanagari",
	},
	teko: {
		label: "Teko",
		fallback: "sans-serif",
		files: cuts("Teko", HINDI),
		offeredFor: "devanagari",
	},
	rozhaOne: {
		label: "Rozha One",
		fallback: "serif",
		files: cuts("RozhaOne", HINDI, ["400"]),
		offeredFor: "devanagari",
	},
	kalam: {
		label: "Kalam",
		fallback: "cursive",
		files: cuts("Kalam", HINDI),
		offeredFor: "devanagari",
	},
} as const satisfies Record<string, CaptionFontSpec>;

export const CAPTION_FONTS = keysOf(CAPTION_FONT_SPECS);

export type CaptionFont = keyof typeof CAPTION_FONT_SPECS;

export const captionFontLabel = (font: CaptionFont): string =>
	CAPTION_FONT_SPECS[font].label;

const coversScript = (font: CaptionFont, script: CaptionScript) =>
	CAPTION_FONT_SPECS[font].files.some((file) => file.script === script);

const SCRIPT_FALLBACKS: Record<Exclude<CaptionScript, "latin">, CaptionFont> = {
	devanagari: "notoSansDevanagari",
};

const fallbackFonts = (font: CaptionFont): CaptionFont[] =>
	keysOf(SCRIPT_FALLBACKS)
		.filter((script) => !coversScript(font, script))
		.map((script) => SCRIPT_FALLBACKS[script]);

/** The face, then a bundled face for each script it lacks, so no glyph falls to whatever the machine has. */
export const captionFontStack = (font: CaptionFont): string => {
	const faces = [font, ...fallbackFonts(font)].map(
		(face) => `"${captionFontLabel(face)}"`,
	);
	return [...faces, CAPTION_FONT_SPECS[font].fallback].join(", ");
};

const registered = new Set<CaptionFont>();

/**
 * Registers caption faces with the document, along with the faces their stack
 * falls back to. Callers supply the URL for a file, since the editor serves
 * `public/` at the site root while the renderer resolves bundled assets itself.
 * A face is remembered only once it has loaded, so asking twice costs nothing
 * and a failed fetch is retried by the next caller rather than leaving the font
 * missing for the session.
 */
export function loadCaptionFonts(
	url: (file: string) => string,
	fonts: readonly CaptionFont[] = CAPTION_FONTS,
): Promise<void> {
	const pending = uniq(fonts.flatMap((font) => [font, ...fallbackFonts(font)]))
		.filter((font) => !registered.has(font))
		.map(async (font) => {
			const { label, files } = CAPTION_FONT_SPECS[font];
			const faces = await Promise.all(
				files.map(({ file, weight, script }) =>
					new FontFace(label, `url(${url(file)})`, {
						weight,
						unicodeRange: UNICODE_RANGES[script],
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

function offeredFor(font: CaptionFont): CaptionScript {
	const spec: CaptionFontSpec = CAPTION_FONT_SPECS[font];
	return spec.offeredFor ?? "latin";
}

/** The faces the picker offers a project: its own script's faces first, then the Latin ones. */
export function captionFontsFor(language: LanguageChoice): CaptionFont[] {
	const script = LANGUAGE_SCRIPTS[language] ?? "latin";
	const offered = CAPTION_FONTS.filter((font) =>
		["latin", script].includes(offeredFor(font)),
	);
	return uniq([...nativeCaptionFonts(language), ...offered]);
}
