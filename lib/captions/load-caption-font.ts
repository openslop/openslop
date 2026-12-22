import type { FontInfo } from "@remotion/google-fonts";
import {
	loadFontFromInfo,
	loadVariableFontFromInfo,
} from "@remotion/google-fonts/from-info";
import { memoAsync } from "@/lib/memo-async";
import {
	captionFontFamily,
	isUploadedFont,
	type CaptionFont,
	type CaptionFontChoice,
	type UploadedFont,
} from "./caption-fonts";
import { GOOGLE_FONTS } from "./google-fonts";

/** Regular and bold, the weights captions draw. */
const CAPTION_WEIGHTS = ["400", "700"];

const loadUploadedFont = memoAsync(
	async (font: UploadedFont): Promise<void> => {
		const face = new FontFace(
			captionFontFamily(font),
			`url(${JSON.stringify(font.url)})`,
		);
		document.fonts.add(await face.load());
	},
	captionFontFamily,
);

/** Remotion loads each subset once per document, and retries a failed one on the next call. */
async function loadGoogleFont(font: CaptionFont): Promise<void> {
	const info: FontInfo = (await GOOGLE_FONTS[font]()).getInfo();
	const options = { subsets: info.subsets, ignoreTooManyRequestsWarning: true };
	const loaded = info.variable
		? loadVariableFontFromInfo(info, "normal", options)
		: loadFontFromInfo(info, "normal", {
				...options,
				weights: CAPTION_WEIGHTS.filter(
					(weight) => weight in info.fonts.normal,
				),
			});
	await loaded.waitUntilDone();
}

export const loadCaptionFont = (font: CaptionFontChoice): Promise<void> =>
	isUploadedFont(font) ? loadUploadedFont(font) : loadGoogleFont(font);
