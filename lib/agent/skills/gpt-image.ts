import { dedent } from "@/lib/dedent";
import { nameRef } from "@/lib/connectors/name-refs";
import type { ModelSkill } from "./model-skills";

// Based on https://developers.openai.com/api/docs/guides/image-prompting?model=gpt-image-2.6
export const gptImage = {
	models: ["GPT Image 2.6 Sunburst"],
	content: dedent`
		- If the image shows text, put the exact words in quotes, say where they go and how many times they appear, and end the prompt with "No other text."
		- Spell unusual words and brand names out letter by letter, like "Zyqo (Z-Y-Q-O)".
		- Keep writing ${nameRef("Name")}. OpenSlop points it at the right reference image, so never number references like "image 1" yourself.
		- Say what to take from each reference, like a face, an outfit or the art style, and what has to stay the same.
		- With format="gif", give the subject a starting pose to come back to, say whether the camera moves, and end with "Make the motion loop smoothly."
	`,
} as const satisfies ModelSkill;
