import { dedent } from "@/lib/dedent";
import type { Skill } from "./registry";

// Based on https://docs.x.ai/developers/model-capabilities/images/prompting-guide and https://runware.ai/docs/models/xai-grok-imagine-image-2-0/guides/prompting.md
export const grokImagine = {
	name: "grok-imagine",
	description:
		"Quirks of the Grok Imagine image model (2.0). Load it before writing <image> prompts for it.",
	content: dedent`
		- Open with the subject. A prompt that starts with mood, film stock or exclusions gets a styled scene with a stand-in subject.
		- Describe what you want, not what to avoid. A long avoid list gets ignored, and what's on it tends to show up anyway.
	`,
} as const satisfies Skill;
