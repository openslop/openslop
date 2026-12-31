import { BASE_OUTPUT } from "@/lib/project/aspect-ratio";
import { keysOf } from "@/lib/utils";

const OUTPUT_WIDTHS = {
	"480p": 864,
	"720p": 1280,
	"1080p": 1920,
	"1440p": 2560,
	"4K": 3840,
};

export type Resolution = keyof typeof OUTPUT_WIDTHS;

export const RESOLUTIONS = keysOf(OUTPUT_WIDTHS);

/** Presets name the landscape width; the factor scales a portrait canvas the same. */
export const renderScale = (resolution: Resolution): number =>
	OUTPUT_WIDTHS[resolution] / BASE_OUTPUT.width;
