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
		"Which elements to generate together, which to generate later, and how to check the results. Load it before generating, with video-prompts if there are videos.",
	content: dedent`
		Generating an element also automatically generates all its stale or ungenerated dependencies first (like the previous visual or a character's avatar), so you can generate most elements in one generate call. Wait to generate an element only when you need to see another element's result before you can write its prompt or generation attributes. There are two cases:

		- A video with ${START_FRAME_ATTR}="${PREVIOUS_VISUAL}". Its Shot 1 has to describe the previous visual's last frame, and you only know what that shows once the previous visual is generated.
		- An asset that uses another asset's picture as a reference (see assets). You need that picture's URL first.

		A video with only ${CONTINUITY_ATTR}="${TOGGLE_ON}" doesn't have to wait. The previous visual is generated first and sent as a reference automatically.

		1. If no element has to wait, call generate without ids. Otherwise call generate with the ids of every ungenerated or stale element, except the waiting elements and any element that depends on one.
		2. Call wait_for_generation for the elements that the waiting elements depend on, then view_result on each. If a result doesn't match its prompt, fix the prompt and generate it again. Outside YOLO mode, offer to do this instead.
		3. Update each waiting element whose dependencies you have now checked: rewrite a video's Shot 1 to match the previous visual's last frame, or add the picture's URL to an asset. Then generate those elements, along with any element that was only waiting for them. Repeat steps 2 and 3 until every element has been generated.
		4. Call wait_for_generation for every element still generating, then view_result on each picture and video you haven't viewed. Fix any that don't match their prompts, as in step 2.

		If you generate a visual again and the next video has ${START_FRAME_ATTR}="${PREVIOUS_VISUAL}", view the new result and update that video's Shot 1 to match it before you generate that video again.

		When every element is generated, compare each video that has ${START_FRAME_ATTR}="${PREVIOUS_VISUAL}" or ${CONTINUITY_ATTR}="${TOGGLE_ON}" with the visual before it. Then check that the scenes work together as one finished video.
	`,
} as const satisfies Skill;
