import { dedent } from "@/lib/dedent";
import { nameRef } from "@/lib/connectors/name-refs";
import type { ModelSkill } from "./model-skills";

// Based on https://runware.ai/docs/models/klingai-video-4-5-preview/guides/prompting and https://runware.ai/docs/models/klingai-video-4-5-preview/guides/dialogue-and-performance
export const kling45 = {
	models: ["Kling 4.5 Preview"],
	content: dedent`
		- Kling 4.5 speaks the dialogue but doesn't hear the characters' voices. Say how each speaker sounds, in the same words in every video.
		- Put spoken lines in quotation marks, and say that only one person speaks at a time.
		- Time ranges like "0-3s" work, for action and for who speaks when.
		- Show emotion through what the face and body do, not by naming it.
		- From fal, it sees the characters' pictures. Keep writing ${nameRef("Name")}, never @Image tags.
		- From OpenSlop and Runware, it sees only the start frame. Describe how each character, location and prop looks, in the same words in every video.
	`,
} as const satisfies ModelSkill;
