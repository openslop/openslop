import { dedent } from "@/lib/dedent";
import type { ModelSkill } from "./model-skills";

// Based on https://developers.openai.com/api/docs/guides/image-prompting?model=gpt-image-2.6
export const gptImage = {
	models: ["GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare"],
	content: dedent`
		- If the image shows text, put the exact words in quotes, say where they go and how many times they appear, and end the prompt with "No other text."
		- Spell unusual words and brand names out letter by letter, like "Zyqo (Z-Y-Q-O)".
		- With format="gif", give the subject a starting pose to come back to, say whether the camera moves, and end with "Make the motion loop smoothly."
	`,
} as const satisfies ModelSkill;
