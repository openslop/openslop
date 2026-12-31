import { dedent } from "@/lib/dedent";
import { nameRef } from "@/lib/connectors/name-refs";
import type { ModelSkill } from "./model-skills";

// Based on https://docs.volcengine.com/docs/ark/seedance-2-5-prompt-guide and https://runware.ai/docs/models/bytedance-seedance-2-6/guides/prompting
export const seedance = {
	models: [
		"Seedance 2.6",
		"Seedance 2.6 Flash",
		"Seedance 2.5",
		"Seedance 2.5 Flash",
	],
	content: dedent`
		- One camera move per shot. Two make the picture unstable.
		- Seedance speaks the dialogue in the voice attached to each character, so never describe how a voice sounds.
		- Keep writing ${nameRef("Name")}. OpenSlop turns it into Seedance's own reference, so never write @Image tags.
	`,
} as const satisfies ModelSkill;
