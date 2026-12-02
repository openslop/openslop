import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Film } from "@/components/ui/icon";
import {
	CAPTION_FONTS,
	nativeCaptionFonts,
} from "@/lib/captions/caption-fonts";
import { VideoSettingsSchema } from "@/lib/project/video-settings";
import { defineTool } from "./define-tool";

export const readVideoSettings = defineTool({
	description: dedent`
	  Read how the video looks: its aspect ratio, transitions, captions and their style, and
	  film effects, as update_video_settings sets them. captionFontsForLanguage lists the
	  caption fonts drawn in the project's language, when it has a script of its own.
	`,
	input: z.object({}),
	output: VideoSettingsSchema.extend({
		captionFontsForLanguage: z.array(z.enum(CAPTION_FONTS)).optional(),
	}),
	icon: Film,
	label: "Reading video settings",
	execute: async (_input, ctx) => {
		const { videoSettings, scriptSettings } = ctx.readProject();
		const fonts = nativeCaptionFonts(scriptSettings.language);
		return {
			...videoSettings,
			...(fonts.length > 0 && { captionFontsForLanguage: fonts }),
		};
	},
	retention: "turn",
});
