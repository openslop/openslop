import { cartesiaSonic } from "./cartesia-sonic";
import { gptImage } from "./gpt-image";
import { grokImagine } from "./grok-imagine";
import { klingOmni } from "./kling-omni";
import { minimaxMusic } from "./minimax-music";
import { mureka } from "./mureka";
import { seedance } from "./seedance";

export type ModelSkill = { models: readonly string[]; content: string };

export const MODEL_SKILLS: readonly ModelSkill[] = [
	cartesiaSonic,
	klingOmni,
	seedance,
	grokImagine,
	gptImage,
	minimaxMusic,
	mureka,
];

export const modelSkillOf = (model: string): string | undefined =>
	MODEL_SKILLS.find(({ models }) => models.includes(model))?.content;
