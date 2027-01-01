import { dedent } from "@/lib/dedent";
import { nameRef } from "@/lib/connectors/name-refs";
import {
	CONTINUITY_ATTR,
	PREVIOUS_VISUAL,
	START_FRAME_ATTR,
} from "@/lib/connectors/video/start-frame";
import type { ModelSkill } from "./model-skills";

// Based on https://www.alibabacloud.com/help/en/model-studio/wan3-video-generation-prompt-guide and https://www.alibabacloud.com/help/en/model-studio/wan3-video-generation-api-reference
export const wan = {
	models: ["Wan 3.0", "Wan 3.0 Prime"],
	content: dedent`
		- Keep writing ${nameRef("Name")}. OpenSlop turns it into Wan's own reference, so never write "Image 1" or "Audio 1".
		- When the video has a ${START_FRAME_ATTR} (${PREVIOUS_VISUAL} or a picture's URL), Wan gets that frame alone: no character pictures or voices, reference images or ${CONTINUITY_ATTR}. Describe how anyone not in the frame looks, and how each voice sounds. Otherwise Wan speaks each line in the voice attached to its character, so never describe how a voice sounds.
		- Wan adds speech and background music of its own unless told not to. Write "No dialogue" in a shot where nobody speaks, and end the prompt with "No background music."
	`,
} as const satisfies ModelSkill;
