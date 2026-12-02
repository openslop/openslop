import { thinkingVariants } from "../reasoning";

// Astra and Sol refuse no thinking at all, and none of them takes minimal.
const EFFORT = ["low", "medium", "high", "xhigh"] as const;

export const OPENAI_TEXT_MODELS = {
	"GPT-6.2 Astra": {
		id: "gpt-6.2-astra",
		cost: "high",
		speed: "low",
		description:
			"OpenAI's most capable model, for the hardest writing and edits.",
		reasoning: EFFORT,
	},
	"GPT-6.2 Sol": {
		id: "gpt-6.2-sol",
		cost: "medium",
		speed: "medium",
		description: "OpenAI's everyday model, a balance of quality and speed.",
		reasoning: EFFORT,
	},
	"GPT-6.1 Terra": {
		id: "gpt-6.1-terra",
		cost: "low",
		speed: "medium",
		description: "Fast and efficient, with clear, natural writing.",
		reasoning: EFFORT,
	},
	"GPT-6 Luna": {
		id: "gpt-6-luna",
		cost: "low",
		speed: "high",
		description: "OpenAI's most efficient model, for quick, simple edits.",
		reasoning: EFFORT,
	},
} as const;

export const OPENAI_LLM_MODELS = thinkingVariants(OPENAI_TEXT_MODELS);
