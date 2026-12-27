import type { ModelSkill } from "./model-skills";

export const mureka = {
	models: ["Mureka 9.5"],
	content: "Keep the prompt under 1,024 characters. The lyrics don't count.",
} as const satisfies ModelSkill;
