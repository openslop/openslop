"use client";

import { useEffect } from "react";
import {
	captionFontsFor,
	loadCaptionFonts,
	type CaptionFont,
} from "@/lib/captions/caption-fonts";
import { useCaptionStyle } from "@/lib/captions/use-caption-style";
import { useProject } from "@/lib/project/use-project";
import { useVideoSetting } from "@/lib/project/use-video-setting";
import { toastError } from "@/lib/toast-error";

const register = (fonts: readonly CaptionFont[]) =>
	loadCaptionFonts((file) => `/fonts/${file}`, fonts).catch((error: unknown) =>
		toastError(error, "Couldn't load caption fonts"),
	);

/** The one face the project captions with, so the preview draws what it exports. */
export function ActiveCaptionFont() {
	const enabled = useVideoSetting("captions");
	const [style] = useCaptionStyle();
	const font = enabled ? style.font : null;

	useEffect(() => {
		if (font) register([font]);
	}, [font]);

	return null;
}

/** The faces the picker offers this project, for the picker and presets that set each row in its own face. */
export function CaptionFontLibrary() {
	const language = useProject((state) => state.scriptSettings.language);

	useEffect(() => {
		register(captionFontsFor(language));
	}, [language]);

	return null;
}
