import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { MagicCaptions } from "@/components/ui/icon";
import { errorMessage } from "@/lib/errors";
import { requireMedia } from "@/lib/project/media";
import { defineTool } from "./define-tool";

export const captionMedia = defineTool({
	description: dedent`
	  Transcribe video and audio files from read_media into timed words, saved on each file so
	  it is only done once. Read the words with view_media.
	`,
	input: z.object({
		urls: z
			.array(z.url())
			.min(1)
			.describe("The files' URLs, exactly as read_media gives them."),
	}),
	output: z.string(),
	icon: MagicCaptions,
	label: "Captioning media",
	execute: async ({ urls }, ctx) => {
		const media = ctx.readProject().media;
		const outcomes = await Promise.allSettled(
			urls.map(async (url) => {
				const item = requireMedia(media, url);
				if (!item.captions) await ctx.captionMedia(item);
			}),
		);
		return outcomes
			.map((outcome, index) =>
				outcome.status === "fulfilled"
					? `Captioned ${urls[index]}.`
					: `Skipped ${urls[index]}: ${errorMessage(outcome.reason)}`,
			)
			.join("\n");
	},
});
