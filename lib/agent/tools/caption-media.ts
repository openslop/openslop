import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { MagicCaptions } from "@/components/ui/icon";
import { errorMessage } from "@/lib/errors";
import { requireMedia } from "@/lib/project/media";
import { defineTool } from "./define-tool";

export const captionMedia = defineTool({
	description: dedent`
	  Transcribe video and audio files from read_media into timed words, saved on each file so
	  it is only done once. Read the words with view_media. If some are still going when it
	  answers, call it again for those.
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
		const { media } = ctx.readProject();
		const interrupted = ctx.interrupted();
		const caption = async (url: string) => {
			const item = requireMedia(media, url);
			const words = item.captions ?? (await ctx.captionMedia(item));
			return words
				? `Captioned ${url}.`
				: `Skipped ${url}: it was cancelled. Leave it unless the user asks.`;
		};
		const outcomes = await Promise.all(
			urls.map((url) =>
				Promise.race([
					caption(url).catch(
						(error: unknown) => `Skipped ${url}: ${errorMessage(error)}`,
					),
					interrupted.then(() => `Still captioning ${url}.`),
				]),
			),
		);
		return outcomes.join("\n");
	},
});
