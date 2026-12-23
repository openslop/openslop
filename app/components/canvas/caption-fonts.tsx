"use client";

import { useEffect } from "react";
import { CAPTION_PRESETS } from "@/lib/captions/caption-presets";
import { loadCaptionFont } from "@/lib/captions/load-caption-font";
import { useCaptionStyle } from "@/lib/captions/use-caption-style";
import { useVideoSetting } from "@/lib/project/use-video-setting";
import { toastError } from "@/lib/toast-error";

const reportFailure = (error: unknown) =>
	toastError(error, "Couldn't load caption fonts");

/** The one font the project captions with, so the preview draws what it exports. */
export function ActiveCaptionFont() {
	const enabled = useVideoSetting("captions");
	const [style] = useCaptionStyle();
	const font = enabled ? style.font : null;

	useEffect(() => {
		if (font) loadCaptionFont(font).catch(reportFailure);
	}, [font]);

	return null;
}

/** The fonts the preset thumbnails caption with. */
export function CaptionPresetFonts() {
	useEffect(() => {
		Promise.all(
			CAPTION_PRESETS.map((preset) => loadCaptionFont(preset.style.font)),
		).catch(reportFailure);
	}, []);

	return null;
}
