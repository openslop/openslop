import { cartesiaSonic } from "./cartesia-sonic";
import { gptImage } from "./gpt-image";
import { grokImagine } from "./grok-imagine";
import { kling45 } from "./kling-4-5";
import { klingOmni } from "./kling-omni";
import { seedance } from "./seedance";
import { wan } from "./wan";

export type ModelSkill = { models: readonly string[]; content: string };

export const MODEL_SKILLS: readonly ModelSkill[] = [
	cartesiaSonic,
	klingOmni,
	kling45,
	seedance,
	grokImagine,
	gptImage,
	wan,
];

export const modelSkillOf = (model: string): string | undefined =>
	MODEL_SKILLS.find(({ models }) => models.includes(model))?.content;
