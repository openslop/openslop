import {
	CAPTION_FONT_SPECS,
	captionFontFamily,
	isUploadedFont,
	type CaptionFontChoice,
} from "./caption-fonts";

type FontSource = { url: string; weight?: string };

function sourcesOf(
	font: CaptionFontChoice,
	bundledUrl: (file: string) => string,
): FontSource[] {
	if (isUploadedFont(font)) return [{ url: font.url }];
	return CAPTION_FONT_SPECS[font].files.map(({ file, weight }) => ({
		url: bundledUrl(file),
		weight,
	}));
}

const cssUrl = (url: string) => `url(${JSON.stringify(url)})`;

const loaded = new Set<string>();

/** Remembered only once it loads, so a failed fetch is retried by the next caller. */
export async function loadCaptionFont(
	font: CaptionFontChoice,
	bundledUrl: (file: string) => string,
): Promise<void> {
	const family = captionFontFamily(font);
	if (loaded.has(family)) return;
	const faces = await Promise.all(
		sourcesOf(font, bundledUrl).map(({ url, weight }) =>
			new FontFace(family, cssUrl(url), { weight }).load(),
		),
	);
	for (const face of faces) document.fonts.add(face);
	loaded.add(family);
}
