import chunk from "lodash/chunk";
import uniq from "lodash/uniq";
import { z } from "zod";
import { storedUrl } from "@/lib/api/request-schema-fields";
import { keysOf } from "@/lib/utils";
import { GOOGLE_FONTS } from "./google-fonts";

export const CAPTION_FONTS = keysOf(GOOGLE_FONTS);

/** A Google Fonts family name, as CSS and Remotion name it. */
export type CaptionFont = keyof typeof GOOGLE_FONTS;

export const UploadedFontSchema = z.object({
	url: storedUrl("A caption font"),
	name: z.string(),
});

export type UploadedFont = z.infer<typeof UploadedFontSchema>;

/** A Google font, or a font file the user uploaded. */
export type CaptionFontChoice = CaptionFont | UploadedFont;

export const isUploadedFont = (font: CaptionFontChoice): font is UploadedFont =>
	typeof font !== "string";

/** An uploaded font's family is its URL, so it never clashes with a Google font or another upload. */
export const captionFontFamily = (font: CaptionFontChoice): string =>
	isUploadedFont(font) ? font.url : font;

export const captionFontLabel = (font: CaptionFontChoice): string =>
	isUploadedFont(font) ? font.name : font;

export const captionFontStack = (font: CaptionFontChoice): string =>
	`"${captionFontFamily(font)}", sans-serif`;

/** Google refuses a stylesheet that names more families than about this. */
const FAMILIES_PER_STYLESHEET = 100;

/** Every font cut down to the letters of the font names, so the picker can set each name in its own font. */
export const CAPTION_FONT_PREVIEW_STYLESHEETS = chunk(
	CAPTION_FONTS,
	FAMILIES_PER_STYLESHEET,
).map((families) => {
	const url = new URL("https://fonts.googleapis.com/css2");
	for (const family of families) url.searchParams.append("family", family);
	url.searchParams.set("text", uniq([...CAPTION_FONTS.join("")]).join(""));
	url.searchParams.set("display", "swap");
	return url.href;
});
