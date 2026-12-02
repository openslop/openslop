import { z } from "zod";
import { storedUrl } from "@/lib/api/request-schema-fields";
import { keysOf } from "@/lib/utils";

export type CaptionFontFile = {
	/** Path under `public/fonts`. */
	file: string;
	/** A range covers a variable font; a single value covers a static cut. */
	weight: string;
};

export type CaptionFontSpec = {
	label: string;
	fallback: string;
	files: CaptionFontFile[];
};

const VARIABLE = "100 900";

/** Self-hosted so preview and render match; picker order: workhorses first, display faces last. */
export const CAPTION_FONT_SPECS = {
	inter: {
		label: "Inter",
		fallback: "sans-serif",
		files: [{ file: "InterVariable.woff2", weight: VARIABLE }],
	},
	montserrat: {
		label: "Montserrat",
		fallback: "sans-serif",
		files: [{ file: "captions/Montserrat.woff2", weight: VARIABLE }],
	},
	poppins: {
		label: "Poppins",
		fallback: "sans-serif",
		files: [
			{ file: "captions/Poppins-400.woff2", weight: "400" },
			{ file: "captions/Poppins-700.woff2", weight: "700" },
		],
	},
	roboto: {
		label: "Roboto",
		fallback: "sans-serif",
		files: [{ file: "captions/Roboto.woff2", weight: VARIABLE }],
	},
	jost: {
		label: "Jost",
		fallback: "sans-serif",
		files: [{ file: "captions/Jost.woff2", weight: VARIABLE }],
	},
	robotoCondensed: {
		label: "Roboto Condensed",
		fallback: "sans-serif",
		files: [{ file: "captions/RobotoCondensed.woff2", weight: VARIABLE }],
	},
	barlowCondensed: {
		label: "Barlow Condensed",
		fallback: "sans-serif",
		files: [
			{ file: "captions/BarlowCondensed-400.woff2", weight: "400" },
			{ file: "captions/BarlowCondensed-700.woff2", weight: "700" },
		],
	},
	oswald: {
		label: "Oswald",
		fallback: "sans-serif",
		files: [{ file: "captions/Oswald.woff2", weight: VARIABLE }],
	},
	bebasNeue: {
		label: "Bebas Neue",
		fallback: "sans-serif",
		files: [{ file: "captions/BebasNeue-400.woff2", weight: "400" }],
	},
	anton: {
		label: "Anton",
		fallback: "sans-serif",
		files: [{ file: "captions/Anton-400.woff2", weight: "400" }],
	},
	archivoBlack: {
		label: "Archivo Black",
		fallback: "sans-serif",
		files: [{ file: "captions/ArchivoBlack-400.woff2", weight: "400" }],
	},
	bangers: {
		label: "Bangers",
		fallback: "cursive",
		files: [{ file: "captions/Bangers-400.woff2", weight: "400" }],
	},
} as const satisfies Record<string, CaptionFontSpec>;

export const CAPTION_FONTS = keysOf(CAPTION_FONT_SPECS);

export type CaptionFont = keyof typeof CAPTION_FONT_SPECS;

export const UploadedFontSchema = z.object({
	url: storedUrl("A caption font"),
	name: z.string(),
});

export type UploadedFont = z.infer<typeof UploadedFontSchema>;

/** A bundled face's key, or a font file the user uploaded. */
export type CaptionFontChoice = CaptionFont | UploadedFont;

export type CaptionFontSource =
	| { kind: "bundled"; font: CaptionFont }
	| ({ kind: "upload" } & UploadedFont);

export const captionFontSource = (
	font: CaptionFontChoice,
): CaptionFontSource =>
	typeof font === "string"
		? { kind: "bundled", font }
		: { kind: "upload", ...font };

type ResolvedFont = { family: string; label: string; fallback: string };

/** An uploaded font's family is its URL, so it never clashes with a bundled face or another upload. */
function resolve(font: CaptionFontChoice): ResolvedFont {
	const source = captionFontSource(font);
	if (source.kind === "upload")
		return { family: source.url, label: source.name, fallback: "sans-serif" };
	const { label, fallback } = CAPTION_FONT_SPECS[source.font];
	return { family: label, label, fallback };
}

export const captionFontFamily = (font: CaptionFontChoice): string =>
	resolve(font).family;

export const captionFontLabel = (font: CaptionFontChoice): string =>
	resolve(font).label;

export function captionFontStack(font: CaptionFontChoice): string {
	const { family, fallback } = resolve(font);
	return `"${family}", ${fallback}`;
}

function filesOf(
	font: CaptionFontChoice,
	bundledUrl: (file: string) => string,
): { url: string; weight?: string }[] {
	const source = captionFontSource(font);
	if (source.kind === "upload") return [{ url: source.url }];
	return CAPTION_FONT_SPECS[source.font].files.map(({ file, weight }) => ({
		url: bundledUrl(file),
		weight,
	}));
}

const registered = new Set<string>();

/** A face is remembered once it loads, so a failed fetch is retried by the next caller. */
export function loadCaptionFonts(
	bundledUrl: (file: string) => string,
	fonts: readonly CaptionFontChoice[] = CAPTION_FONTS,
): Promise<void> {
	const pending = fonts
		.filter((font) => !registered.has(captionFontFamily(font)))
		.map(async (font) => {
			const family = captionFontFamily(font);
			const faces = await Promise.all(
				filesOf(font, bundledUrl).map(({ url, weight }) =>
					new FontFace(family, `url(${url})`, { weight }).load(),
				),
			);
			for (const face of faces) document.fonts.add(face);
			registered.add(family);
		});

	return Promise.all(pending).then(() => undefined);
}
