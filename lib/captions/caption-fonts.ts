import { z } from "zod";
import { storedUrl } from "@/lib/api/request-schema-fields";
import { keysOf } from "@/lib/utils";

type CaptionFontFile = {
	/** Path under `public/fonts`. */
	file: string;
	/** A range covers a variable font; a single value covers a static cut. */
	weight: string;
};

type CaptionFontSpec = {
	label: string;
	fallback: string;
} & (
	| { files: CaptionFontFile[] }
	/** Path under `public/fonts` to Google Fonts' unicode-range slices of a face too big to fetch whole. */
	| { slices: string; weight: string }
);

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
	notoSans: {
		label: "Noto Sans",
		fallback: "sans-serif",
		files: [{ file: "captions/NotoSans.woff2", weight: VARIABLE }],
	},
	notoSansJp: {
		label: "Noto Sans JP",
		fallback: "sans-serif",
		slices: "captions/NotoSansJP/slices.json",
		weight: VARIABLE,
	},
	notoSansKr: {
		label: "Noto Sans KR",
		fallback: "sans-serif",
		slices: "captions/NotoSansKR/slices.json",
		weight: VARIABLE,
	},
	notoSansSc: {
		label: "Noto Sans SC",
		fallback: "sans-serif",
		slices: "captions/NotoSansSC/slices.json",
		weight: VARIABLE,
	},
	dmSans: {
		label: "DM Sans",
		fallback: "sans-serif",
		files: [{ file: "captions/DMSans.woff2", weight: VARIABLE }],
	},
	manrope: {
		label: "Manrope",
		fallback: "sans-serif",
		files: [{ file: "captions/Manrope.woff2", weight: VARIABLE }],
	},
	plusJakartaSans: {
		label: "Plus Jakarta Sans",
		fallback: "sans-serif",
		files: [{ file: "captions/PlusJakartaSans.woff2", weight: VARIABLE }],
	},
	sora: {
		label: "Sora",
		fallback: "sans-serif",
		files: [{ file: "captions/Sora.woff2", weight: VARIABLE }],
	},
	jost: {
		label: "Jost",
		fallback: "sans-serif",
		files: [{ file: "captions/Jost.woff2", weight: VARIABLE }],
	},
	josefinSans: {
		label: "Josefin Sans",
		fallback: "sans-serif",
		files: [{ file: "captions/JosefinSans.woff2", weight: VARIABLE }],
	},
	robotoCondensed: {
		label: "Roboto Condensed",
		fallback: "sans-serif",
		files: [{ file: "captions/RobotoCondensed.woff2", weight: VARIABLE }],
	},
	lora: {
		label: "Lora",
		fallback: "serif",
		files: [{ file: "captions/Lora.woff2", weight: VARIABLE }],
	},
	ebGaramond: {
		label: "EB Garamond",
		fallback: "serif",
		files: [{ file: "captions/EBGaramond.woff2", weight: VARIABLE }],
	},
	robotoSlab: {
		label: "Roboto Slab",
		fallback: "serif",
		files: [{ file: "captions/RobotoSlab.woff2", weight: VARIABLE }],
	},
	podkova: {
		label: "Podkova",
		fallback: "serif",
		files: [{ file: "captions/Podkova.woff2", weight: VARIABLE }],
	},
	robotoMono: {
		label: "Roboto Mono",
		fallback: "monospace",
		files: [{ file: "captions/RobotoMono.woff2", weight: VARIABLE }],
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

export const isUploadedFont = (font: CaptionFontChoice): font is UploadedFont =>
	typeof font !== "string";

type ResolvedFont = { family: string; label: string; fallback: string };

/** An uploaded font's family is its URL, so it never clashes with a bundled face or another upload. */
function resolve(font: CaptionFontChoice): ResolvedFont {
	if (isUploadedFont(font))
		return { family: font.url, label: font.name, fallback: "sans-serif" };
	const { label, fallback } = CAPTION_FONT_SPECS[font];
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
