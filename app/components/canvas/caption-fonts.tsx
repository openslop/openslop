"use client";

import { useEffect } from "react";
import {
	loadCaptionFonts,
	type CaptionFont,
} from "@/lib/captions/caption-fonts";
import { useCaptionStyle } from "@/lib/captions/use-caption-style";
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

/** Faces a list sets each row in, registered while the list is shown. */
export function CaptionFontLibrary({
	fonts,
}: {
	fonts: readonly CaptionFont[];
}) {
	useEffect(() => {
		register(fonts);
	}, [fonts]);

	return null;
}
