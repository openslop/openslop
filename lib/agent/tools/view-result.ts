import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Eye } from "@/components/ui/icon";
import {
	ResultViewSchema,
	type ResultView,
	type VideoView,
} from "../element-result";
import { seconds } from "@/lib/format";
import { defineTool, imageOutput } from "./define-tool";

const wordLine = ({ text, startMs, endMs }: ResultView["words"][number]) =>
	`[${seconds(startMs / 1000)}-${seconds(endMs / 1000)}] ${text}`;

const videoLines = (video: VideoView) =>
	"frames" in video
		? video.frames.map(({ atSec, url }) => `frame at ${seconds(atSec)}: ${url}`)
		: [
				...video.contactSheets.map(({ url }) => `contact sheet: ${url}`),
				`last frame: ${video.lastFrameUrl}`,
			];

/** What the model is about to see, URL by URL, then every word with its time. */
export const describeResult = ({
	durationSec,
	images,
	video,
	words,
}: ResultView) =>
	[
		...(durationSec > 0 ? [`${seconds(durationSec)} long`] : []),
		...images.map(({ url }) => `image: ${url}`),
		...(video ? videoLines(video) : []),
		...words.map(wordLine),
	].join("\n");

const videoPictures = (video: VideoView) =>
	"frames" in video ? video.frames : video.contactSheets;

/** The pictures the model is shown, in the order `describeResult` lists them. */
export const shownUrls = ({ images, video }: ResultView) =>
	[...images, ...(video ? videoPictures(video) : [])].map(({ url }) => url);

export const frameTimes = z
	.array(z.number().nonnegative())
	.min(1)
	.optional()
	.describe(
		"Seconds from the start of the source video (matching the contact sheet labels). Returns full-size frames with their URLs instead of contact sheets.",
	);

export const viewResult = defineTool({
	description: dedent`
	  Look at what an element holds, generated or uploaded, and compare it to the element's
	  text. Look before commenting on a result. An image comes back as itself. A video
	  comes back as its full length, the URL of its last frame, and contact sheets of a frame a
	  second from trimStart to trimEnd, in reading order with each frame's time on it. Pass
	  \`at\` to get full-size frames with their own URLs instead of contact sheets. A voice
	  line, sound or music comes back as its length, with every word and when it is said where
	  there are words. Take the id from read_script.
	`,
	input: z.object({
		id: z
			.string()
			.min(1)
			.describe("The element's id, exactly as read_script gives it."),
		at: frameTimes,
	}),
	output: ResultViewSchema,
	icon: Eye,
	toModelOutput: ({ output }) =>
		imageOutput(describeResult(output), ...shownUrls(output)),
	retention: "turn",
	label: "Viewing result",
	execute: async ({ id, at }, ctx) => {
		const result = await ctx.elementResult(id, at);
		if (!result)
			throw new Error(
				`There is no element ${id} on the canvas. Read the script for the ids there are.`,
			);
		if (!result.ok)
			throw new Error(
				`${id} ${result.reason}, so there is nothing to look at.`,
			);
		return result.view;
	},
});
