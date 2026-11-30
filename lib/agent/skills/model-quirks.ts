import { cartesiaSonic } from "./cartesia-sonic";
import { gptImage } from "./gpt-image";
import { grokImagine } from "./grok-imagine";
import { klingOmni } from "./kling-omni";
import { seedance } from "./seedance";

/** How to prompt particular models. read_model_attributes hands them out, so they stay out of the skill index. */
export type ModelQuirks = { models: readonly string[]; content: string };

export const MODEL_QUIRKS: readonly ModelQuirks[] = [
	cartesiaSonic,
	klingOmni,
	seedance,
	grokImagine,
	gptImage,
];

export const quirksOf = (model: string): string | undefined =>
	MODEL_QUIRKS.find(({ models }) => models.includes(model))?.content;
