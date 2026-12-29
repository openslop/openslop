import { dedent } from "@/lib/dedent";
import { nameRef } from "@/lib/connectors/name-refs";
import type { ModelSkill } from "./model-skills";

// Based on https://kling.ai/quickstart/klingai-video-3-omni-model-user-guide, https://kling.ai/quickstart/kling-4-model-user-guide, https://kling.ai/document-api/api/usage-guide/kling-4-0 and https://kling.ai/blog/kling-video-3-omni-reference-workflows-multi-element
export const klingOmni = {
	models: [
		"Kling 3 Omni",
		"Kling 3 Omni Pro",
		"Kling 4 Omni",
		"Kling 4.0",
		"Kling 4.0 Flash",
	],
	content: dedent`
		- Kling speaks the dialogue itself. Keep the speaker's face in frame.
		- Kling 3 Omni, Kling 3 Omni Pro and Kling 4 Omni speak in the voice that comes with each character's picture, so never describe how a voice sounds. Kling 4.0 and Kling 4.0 Flash hear no character's voice, so describe how each speaker sounds.
		- Kling 3 Omni speaks only Chinese, English, Japanese, Korean and Spanish. Kling 4 Omni, Kling 4.0 and Kling 4.0 Flash also speak Portuguese, German, French and Hindi.
		- Keep writing ${nameRef("Name")}. OpenSlop turns it into Kling's own reference, so never write <<<element_N>>> or @Element tags.
		- Kling 4 Omni handles fast action well: tracking, orbiting and close-ups inside moving scenes.
	`,
} as const satisfies ModelSkill;
