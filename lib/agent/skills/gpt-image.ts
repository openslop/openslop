import { dedent } from "@/lib/dedent";
import type { ModelQuirks } from "./model-quirks";

// Based on https://developers.openai.com/api/docs/guides/image-prompting?model=gpt-image-2.6
export const gptImage = {
	models: ["GPT Image 2.6 Sunburst"],
	content: dedent`
		- If the image shows text, put the exact words in quotes and end the prompt with "No other text."
		- Spell unusual words and brand names out letter by letter, like "Zyqo (Z-Y-Q-O)".
	`,
} as const satisfies ModelQuirks;
