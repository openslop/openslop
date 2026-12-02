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
	  caption fonts drawn in the project's language, empty when it needs none of its own.
	`,
	input: z.object({}),
	output: VideoSettingsSchema.extend({
		captionFontsForLanguage: z.array(z.enum(CAPTION_FONTS)),
	}),
	icon: Film,
	label: "Reading video settings",
	execute: async (_input, ctx) => {
		const { videoSettings, scriptSettings } = ctx.readProject();
		return {
			...videoSettings,
			captionFontsForLanguage: nativeCaptionFonts(scriptSettings.language),
		};
	},
	retention: "turn",
});
