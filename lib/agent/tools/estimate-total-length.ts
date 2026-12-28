import sumBy from "lodash/sumBy";
import { dedent } from "@/lib/dedent";
import { z } from "zod";
import {
	SPEECH_WORDS_PER_MINUTE,
	videoLengthBudget,
} from "@/lib/project/video-length";
import { trimEndDef } from "@/lib/connectors/attributes/common";
import { Hourglass } from "@/components/ui/icon";
import { seconds } from "@/lib/format";
import { defineTool } from "./define-tool";

const minutes = (sec: number) => (sec / 60).toFixed(1);

export const estimateTotalLength = defineTool({
	description: dedent`
	  Estimate how long the video will be once everything is generated, against the target length.
	  Speech counts at ${SPEECH_WORDS_PER_MINUTE} words a minute. Each video counts its
	  \`duration\`, or an uploaded video its own length, cut to its trim. An image counts
	  its \`${trimEndDef.key}\`, if set.

	  You can't tell length by reading the script. To hit the target, change the script, then
	  run this again.
	`,
	input: z.object({}),
	output: z.string(),
	icon: Hourglass,
	label: "Timing video",
	execute: async (_input, ctx) => {
		const words = sumBy(ctx.estimateSpeechLengths(), "words");
		const runtime = ctx.estimateRuntime();
		const { length } = ctx.readProject().scriptSettings;
		const estimate = `About ${seconds(runtime)} of video (${minutes(runtime)} minutes), carrying ${words} spoken words.`;

		const budget = videoLengthBudget(length);
		if (!budget) return `${estimate} Target: auto, so any length is fine.`;

		const { minSec, maxSec } = budget;
		const target = `${estimate} Target: ${length} (${seconds(minSec)} to ${seconds(maxSec)})`;
		if (runtime < minSec)
			return `${target} - under by ${seconds(minSec - runtime)}.`;
		if (runtime > maxSec)
			return `${target} - over by ${seconds(runtime - maxSec)}.`;
		return `${target} - within the target range.`;
	},
});
