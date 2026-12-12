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

/** Holds the render until the caption font loads, so no frame bakes in a fallback. */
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
