import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Eye } from "@/components/ui/icon";
import { requireMedia } from "@/lib/project/media";
import { ResultViewSchema } from "../element-result";
import { defineTool, imageOutput } from "./define-tool";
import { describeResult, frameTimes, shownUrls } from "./view-result";

const MediaViewSchema = ResultViewSchema.extend({ name: z.string() });

type MediaView = z.infer<typeof MediaViewSchema>;

const describeMedia = ({ name, ...view }: MediaView) =>
	`${name}\n${describeResult(view)}`;

export const viewMedia = defineTool({
	description: dedent`
	  Look at files from read_media, every one you need in a single call so you see them side
	  by side. An image comes back as itself. A video comes back as its length, the URL of
	  its last frame, and contact sheets of a frame a second with each frame's time on it,
	  or full-size frames with their own URLs when you pass \`at\` for that file. Audio comes
	  back as its length. If captions exist, every timed word is included.
	`,
	input: z.object({
		files: z
			.array(
				z.object({
					url: z
						.url()
						.describe("The file's URL, exactly as read_media gives it."),
					at: frameTimes,
				}),
			)
			.min(1),
	}),
	output: z.array(MediaViewSchema),
	icon: Eye,
	toModelOutput: ({ output }) =>
		imageOutput(
			output.map(describeMedia).join("\n\n"),
			...output.flatMap(shownUrls),
		),
	retention: "turn",
	label: "Viewing media",
	execute: async ({ files }, ctx) => {
		const media = ctx.readProject().media;
		return Promise.all(
			files.map(async ({ url, at }) => {
				const item = requireMedia(media, url);
				return { name: item.name, ...(await ctx.viewMedia(item, at)) };
			}),
		);
	},
});
