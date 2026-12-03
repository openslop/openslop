import { memoAsync } from "@/lib/memo-async";
import {
	CAPTION_FONT_SPECS,
	VARIABLE,
	captionFontFamily,
	isUploadedFont,
	type CaptionFontChoice,
} from "./caption-fonts";

type BundledUrl = (file: string) => string;

type FontSlice = { file: string; unicodeRange: string };

async function fetchSlices(url: string): Promise<FontSlice[]> {
	const response = await fetch(url);
	if (!response.ok)
		throw new Error(`${response.status} ${response.statusText}: ${url}`);
	return (await response.json()) as FontSlice[];
}

/** A slice is fetched by the browser only once text it covers is drawn. */
async function register(
	font: CaptionFontChoice,
	bundledUrl: BundledUrl,
): Promise<void> {
	const family = captionFontFamily(font);
	const face = (url: string, descriptors?: FontFaceDescriptors) =>
		new FontFace(family, `url(${url})`, descriptors);
	if (isUploadedFont(font)) {
		document.fonts.add(await face(font.url).load());
		return;
	}
	const spec = CAPTION_FONT_SPECS[font];
	if ("slices" in spec) {
		const slices = await fetchSlices(bundledUrl(spec.slices));
		for (const { file, unicodeRange } of slices)
			document.fonts.add(
				face(bundledUrl(file), { weight: VARIABLE, unicodeRange }),
			);
		return;
	}
	const faces = await Promise.all(
		spec.files.map(({ file, weight }) =>
			face(bundledUrl(file), { weight }).load(),
		),
	);
	for (const loaded of faces) document.fonts.add(loaded);
}

const registerOnce = memoAsync(register, (font) => captionFontFamily(font));

/** Callers share one load; a failed one is retried by the next caller. */
export async function loadCaptionFont(
	font: CaptionFontChoice,
	bundledUrl: BundledUrl,
	text?: string,
): Promise<void> {
	await registerOnce(font, bundledUrl);
	if (text) await document.fonts.load(`1em "${captionFontFamily(font)}"`, text);
}
