import type { ModelSkill } from "./model-skills";

export const minimaxMusic = {
	models: ["MiniMax Music 3"],
	content:
		"In lyrics, put each tag, like [verse] or [chorus], on its own line. Words on the same line as a tag aren't sung.",
} as const satisfies ModelSkill;
