import { useEffect, useState } from "react";
import {
	cancelRender,
	continueRender,
	delayRender,
	staticFile,
} from "remotion";
import {
	captionFontLabel,
	type CaptionFontChoice,
} from "@/lib/captions/caption-fonts";
import { loadCaptionFont } from "@/lib/captions/load-caption-font";

/**
 * The one face this composition captions with. Rendering is held until it is
 * ready, so a frame cannot be captured mid-load and bake in a fallback.
 */
export function ActiveCaptionFont({ font }: { font: CaptionFontChoice }) {
	const [handle] = useState(() =>
		delayRender(`Loading caption font: ${captionFontLabel(font)}`),
	);

	useEffect(() => {
		loadCaptionFont(font, (file) => staticFile(`fonts/${file}`)).then(
			() => continueRender(handle),
			cancelRender,
		);
	}, [font, handle]);

	return null;
}
