import {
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
		Generating an element also automatically generates all its stale or ungenerated dependencies first (like the previous visual or a character's avatar), so generate as many elements as you can in one call. Wait to generate an element only when you need to see another element's result before you can write its prompt or generation attributes:

		- A video with ${START_FRAME_ATTR}="${PREVIOUS_VISUAL}". Its Shot 1 has to describe the previous visual's last frame.
		- An asset that uses another asset's picture as a reference (see assets).

		1. If no element has to wait, call generate without ids. Otherwise pass the ids of every ungenerated or stale element, except the waiting elements and any that depend on them.
		2. Call wait_for_generation, starting with the elements that the waiting elements depend on, then view_result on each new picture and video. Fix a result's prompt and generate it again only if it has a mistake the viewer would notice. Outside YOLO mode, offer to generate it again instead.
		3. Rewrite each waiting video's Shot 1 to match the previous visual's last frame, or add the picture's URL to the waiting asset. Then generate it and the elements that depend on it. Repeat steps 2 and 3 until every element is generated.

		Cancel only queued elements. Let ones already generating finish, since they're paid for either way, unless the user asks you to stop them. To redo one that's generating, cancel every queued element that depends on it, directly or indirectly, and wait for it to finish. Then generate them all again, following the steps above.
	`,
} as const satisfies Skill;
