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
		"What to generate at once, what to hold back until an earlier result is in, and how to check results. Load it before generating, with video-prompts if there are videos.",
	content: dedent`
		Generating an element also generates what it uses, in the right order, so most of the script can go at once. Hold an element back only when its prompt depends on how an earlier result comes out.

		That is a video joined to the visual before it, with ${START_FRAME_ATTR}="${PREVIOUS_VISUAL}" or ${CONTINUITY_ATTR}="${TOGGLE_ON}". It is made from that visual's real result, which never matches its prompt exactly.

		1. If any video is joined, generate by id everything ungenerated or stale except the joined videos. Otherwise leave out ids.
		2. wait_for_generation on the visuals a held video is joined to, then view_result on each. If one is wrong, fix its text and generate it again, or offer to outside YOLO mode.
		3. Where a held video's text doesn't match what really came out, rewrite it to match, then generate it. Repeat until none are held.

		Generating a visual again makes the videos joined to it stale, so check their text the same way first.

		Once everything is generated, look at the results you haven't seen, compare each joined video with the visual before it, and judge the video as a whole.
	`,
} as const satisfies Skill;
