"use client";

import { useEffect } from "react";
import { CAPTION_FONTS } from "@/lib/captions/caption-fonts";
import { loadCaptionFont } from "@/lib/captions/load-caption-font";
import { useCaptionStyle } from "@/lib/captions/use-caption-style";
import { useVideoSetting } from "@/lib/project/use-video-setting";
import { toastError } from "@/lib/toast-error";

const fontUrl = (file: string) => `/fonts/${file}`;

const reportFailure = (error: unknown) =>
	toastError(error, "Couldn't load caption fonts");

/** The one face the project captions with, so the preview draws what it exports. */
export function ActiveCaptionFont() {
	const enabled = useVideoSetting("captions");
	const [style] = useCaptionStyle();
	const font = enabled ? style.font : null;

	useEffect(() => {
		if (font) loadCaptionFont(font, fontUrl).catch(reportFailure);
	}, [font]);

	return null;
}

/** Every bundled face, for the picker and presets that set each row in its own face. */
export function CaptionFontLibrary() {
	useEffect(() => {
		Promise.all(
			CAPTION_FONTS.map((font) => loadCaptionFont(font, fontUrl)),
		).catch(reportFailure);
	}, []);

	return null;
}
