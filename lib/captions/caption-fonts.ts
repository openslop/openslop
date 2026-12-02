import { z } from "zod";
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

export const UploadedFontSchema = z.object({ url: z.url() });

export type UploadedFont = z.infer<typeof UploadedFontSchema>;

/** A bundled face, or a font file the user uploaded. */
export type CaptionFontChoice = CaptionFont | UploadedFont;

/** An uploaded font's family is its URL, so two uploads never share a name. */
export const captionFontKey = (font: CaptionFontChoice): string =>
	typeof font === "string" ? font : font.url;

export const captionFontLabel = (font: CaptionFontChoice): string =>
	typeof font === "string"
		? CAPTION_FONT_SPECS[font].label
		: decodeURIComponent(
				new URL(font.url).pathname.split("/").pop() ?? font.url,
			).replace(/\.\w+$/, "");

export const captionFontStack = (font: CaptionFontChoice): string =>
	typeof font === "string"
		? `"${CAPTION_FONT_SPECS[font].label}", ${CAPTION_FONT_SPECS[font].fallback}`
		: `"${font.url}", sans-serif`;

const facesOf = (
	font: CaptionFontChoice,
	url: (file: string) => string,
): FontFace[] =>
	typeof font === "string"
		? CAPTION_FONT_SPECS[font].files.map(
				({ file, weight }) =>
					new FontFace(CAPTION_FONT_SPECS[font].label, `url(${url(file)})`, {
						weight,
					}),
			)
		: [new FontFace(font.url, `url(${font.url})`)];

const registered = new Set<string>();

/**
 * Registers caption faces with the document. Callers supply the URL for a
 * bundled file, since the editor serves `public/` at the site root while the
 * renderer resolves bundled assets itself. A face is remembered only once it
 * has loaded, so a failed fetch is retried by the next caller.
 */
export function loadCaptionFonts(
	url: (file: string) => string,
	fonts: readonly CaptionFontChoice[] = CAPTION_FONTS,
): Promise<void> {
	const pending = fonts
		.filter((font) => !registered.has(captionFontKey(font)))
		.map(async (font) => {
			const faces = await Promise.all(
				facesOf(font, url).map((face) => face.load()),
			);
			for (const face of faces) document.fonts.add(face);
			registered.add(captionFontKey(font));
		});

	return Promise.all(pending).then(() => undefined);
}
