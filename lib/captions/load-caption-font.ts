import {
	CAPTION_FONT_SPECS,
	VARIABLE,
	captionFontFamily,
	isUploadedFont,
	type CaptionFontChoice,
} from "./caption-fonts";

type BundledUrl = (file: string) => string;

type FontSlice = { file: string; unicodeRange: string };

function slicesOf(font: CaptionFontChoice): string | undefined {
	if (isUploadedFont(font)) return undefined;
	const spec = CAPTION_FONT_SPECS[font];
	return "slices" in spec ? spec.slices : undefined;
}

async function fetchSlices(url: string): Promise<FontSlice[]> {
	const response = await fetch(url);
	if (!response.ok)
		throw new Error(`${response.status} ${response.statusText}: ${url}`);
	return (await response.json()) as FontSlice[];
}

type FontSource = { url: string; weight?: string };

function sourcesOf(
	font: CaptionFontChoice,
	bundledUrl: BundledUrl,
): FontSource[] {
	if (isUploadedFont(font)) return [{ url: font.url }];
	const spec = CAPTION_FONT_SPECS[font];
	if ("slices" in spec) return [];
	return spec.files.map(({ file, weight }) => ({
		url: bundledUrl(file),
		weight,
	}));
}

/** A slice is fetched by the browser only once text it covers is drawn. */
async function register(
	font: CaptionFontChoice,
	bundledUrl: BundledUrl,
): Promise<void> {
	const family = captionFontFamily(font);
	const slices = slicesOf(font);
	if (slices) {
		for (const { file, unicodeRange } of await fetchSlices(bundledUrl(slices)))
			document.fonts.add(
				new FontFace(family, `url(${bundledUrl(file)})`, {
					weight: VARIABLE,
					unicodeRange,
				}),
			);
		return;
	}
	const faces = await Promise.all(
		sourcesOf(font, bundledUrl).map(({ url, weight }) =>
			new FontFace(family, `url(${url})`, { weight }).load(),
		),
	);
	for (const face of faces) document.fonts.add(face);
}

const loaded = new Set<string>();

/**
 * Remembered only once it loads, so a failed fetch is retried by the next caller.
 * With `text`, a sliced face also waits for the slices that text uses.
 */
export async function loadCaptionFont(
	font: CaptionFontChoice,
	bundledUrl: BundledUrl,
	text?: string,
): Promise<void> {
	const family = captionFontFamily(font);
	if (!loaded.has(family)) {
		await register(font, bundledUrl);
		loaded.add(family);
	}
	if (text && slicesOf(font))
		await document.fonts.load(`1em "${family}"`, text);
}
