import type { LlmModelEntry } from "@/lib/connectors/types";

// Astra and Sol refuse no thinking at all, and none of them takes minimal.
const EFFORT = ["low", "medium", "high", "xhigh"] as const;

export const OPENAI_LLM_MODELS = {
	"GPT-6.2 Astra": {
		id: "gpt-6.2-astra",
		cost: "high",
		speed: "low",
		description:
			"OpenAI's most capable model, for the hardest writing and edits.",
		reasoningLevels: EFFORT,
	},
	"GPT-6.2 Sol": {
		id: "gpt-6.2-sol",
		cost: "medium",
		speed: "medium",
		description: "OpenAI's everyday model, a balance of quality and speed.",
		reasoningLevels: EFFORT,
	},
	"GPT-6.1 Terra": {
		id: "gpt-6.1-terra",
		cost: "low",
		speed: "medium",
		description: "Fast and efficient, with clear, natural writing.",
		reasoningLevels: EFFORT,
	},
	"GPT-6 Luna": {
		id: "gpt-6-luna",
		cost: "low",
		speed: "high",
		description: "OpenAI's most efficient model, for quick, simple edits.",
		reasoningLevels: EFFORT,
	},
} as const satisfies Record<string, LlmModelEntry>;
