import { TOGGLE_ON } from "@/lib/canvas/types";
import {
	CONTINUITY_ATTR,
	PREVIOUS_VISUAL,
	START_FRAME_ATTR,
} from "@/lib/connectors/video/start-frame";
import { dedent } from "@/lib/dedent";
import type { Skill } from "./registry";

export const generate = {
	name: "generate",
	description:
		"What to generate first, and how to check each result before the next one builds on it. Load it before generating, with video-prompts if there are videos.",
	content: dedent`
		A video with ${START_FRAME_ATTR}="${PREVIOUS_VISUAL}" or ${CONTINUITY_ATTR}="${TOGGLE_ON}" is joined to the visual before it. It is made from that visual's real result, which never matches its prompt exactly, so check that result before generating the video.

		## Order
		Generate by id, and only what is ungenerated, stale or wrong, since an id generates again even if it's up to date. Leaving out ids generates joined videos unchecked.
		1. Assets first. Every visual copies their pictures.
		2. Then visuals in rounds: each round, the ones that aren't joined, or are joined to one you have checked.

		Speech, sound and music can start any time. Don't hold up a round for them.

		## Each round
		1. After generate, call wait_for_generation on the visuals the next round is joined to, then view_result on each. Check the rest once the last round is going.
		2. Check each result against its text and, if it's joined, the visual before it: place, light, weather, clothes, props and positions. If it's wrong, fix its text and generate it again, or offer to outside YOLO mode.
		3. Where the text of a video joined to it doesn't match what really came out, rewrite it to match before generating it. Do the same whenever you generate a visual again.

		Once everything is generated, judge the video as a whole.
	`,
} as const satisfies Skill;
