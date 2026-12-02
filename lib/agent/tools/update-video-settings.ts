import upperFirst from "lodash/upperFirst";
import { dedent } from "@/lib/dedent";
import merge from "lodash/merge";
import { z } from "zod";
import {
	CAPTION_PRESET_KEYS,
	captionPresetLabel,
	captionPresetStyle,
} from "@/lib/captions/caption-presets";
import {
	CAPTION_ALIGN_X,
	CAPTION_ALIGN_Y,
	CAPTION_BASE_HEIGHT,
	CAPTION_CASINGS,
	CAPTION_PALETTE,
	CAPTION_RANGES,
	CaptionStyleSchema,
} from "@/lib/captions/caption-style";
import {
	CAPTION_FONTS,
	CAPTION_SCRIPTS,
	captionFontsDrawing,
} from "@/lib/captions/caption-fonts";
import { Film } from "@/components/ui/icon";
import { ASPECT_RATIOS, AspectRatioSchema } from "@/lib/project/aspect-ratio";
import { TRANSITION_TYPES } from "@/lib/render/transitions";
import { defineTool } from "./define-tool";
import { atLeastOne } from "./inputs";

/** Derived from the style itself, so the tool can express exactly what the panel can. */
const textStylePatch = CaptionStyleSchema.shape.base.partial();

const stylePatch = CaptionStyleSchema.partial().extend({
	base: textStylePatch.optional(),
	activeWord: textStylePatch.optional(),
});

const range = ({ min, max }: { min: number; max: number }) =>
	`${min} to ${max}`;

export const updateVideoSettings = defineTool({
	description: dedent`
	  Change how the video looks: its aspect ratio, the transition between one visual and the
	  next, the captions burned into it and the film effects over the whole frame. Send only what
	  changes. It applies to the preview and the export right away. To change how long the
	  video runs, edit_script.

	  - aspectRatio: ${ASPECT_RATIOS.join(", ")}
	  - transitionType: ${TRANSITION_TYPES.join(", ")}
	  - filmGrain: real 35mm film grain over the whole frame
	  - rgbSplit: a subtle red and blue fringe at every edge, like a vintage lens
	  - captions: whether captions are drawn at all
	  - captionPreset: ${CAPTION_PRESET_KEYS.join(", ")}. A preset resets the whole caption look;
	    a captionStyle sent with it applies on top. Without one, captionStyle changes apply to
	    the style the project already has.
	  - captionStyle:
	    - font: ${CAPTION_FONTS.join(", ")}${CAPTION_SCRIPTS.map((script) => `; for ${upperFirst(script)} text: ${captionFontsDrawing(script).join(", ")}`).join("")}
	    - fontSize: ${range(CAPTION_RANGES.fontSize)}, authored against a ${CAPTION_BASE_HEIGHT}px-tall frame
	    - casing: ${CAPTION_CASINGS.join(", ")}
	    - alignX: ${CAPTION_ALIGN_X.join(", ")}; alignY: ${CAPTION_ALIGN_Y.join(", ")}
	    - lineMs: ${range(CAPTION_RANGES.lineMs)}, how long a line gathers words before the next starts; 0 shows one word at a time
	    - base is every word; activeWord is the word being spoken. Each takes fill, bold,
	      italic, underline, a border (width ${range(CAPTION_RANGES.borderWidth)} plus a color)
	      or null for none, and a background color or null for none.

	  Colors are hex. The pickers offer ${CAPTION_PALETTE.join(", ")}; prefer those unless the
	  user names a color of their own.
	`,
	input: z
		.object({
			aspectRatio: AspectRatioSchema.optional(),
			transitionType: z.enum(TRANSITION_TYPES).optional(),
			captions: z.boolean().optional(),
			captionPreset: z.enum(CAPTION_PRESET_KEYS).optional(),
			captionStyle: stylePatch.optional(),
			filmGrain: z.boolean().optional(),
			rgbSplit: z.boolean().optional(),
		})
		.refine(...atLeastOne("video setting")),
	output: z.string(),
	icon: Film,
	label: "Updating video settings",
	execute: async ({ captionPreset, captionStyle, ...rest }, ctx) => {
		const style = captionPreset
			? merge({}, captionPresetStyle(captionPreset), captionStyle)
			: captionStyle;
		ctx.updateVideoSettings({ ...rest, ...(style && { captionStyle: style }) });

		const changed = [
			...Object.entries(rest).map(([key, value]) => `${key} to ${value}`),
			captionPreset &&
				`the ${captionPresetLabel(captionPreset)} caption preset`,
			...Object.keys(captionStyle ?? {}).map((key) => `caption ${key}`),
		].filter(Boolean);

		return `Set ${changed.join(", ")}. The preview and the export show it now.`;
	},
});
