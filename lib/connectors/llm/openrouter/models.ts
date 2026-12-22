import type { LlmModelEntry } from "@/lib/connectors/types";

// Each model's supported_efforts at https://openrouter.ai/api/v1/models, down to those the app offers.
const EFFORTS = ["low", "medium", "high", "xhigh"] as const;

/** One model per family, and only those that take both tools and images. */
export const OPENROUTER_LLM_MODELS = {
	"Claude Opus 5.6": {
		id: "anthropic/claude-opus-5.6",
		cost: "high",
		speed: "low",
		description: "Best for the strongest writing and storytelling.",
		efforts: EFFORTS,
	},
	"GPT-6.3 Astra": {
		id: "openai/gpt-6.3-astra",
		cost: "high",
		speed: "low",
		description:
			"OpenAI's most capable model, for the hardest writing and edits.",
		efforts: EFFORTS,
	},
	"Gemini 4 Neon": {
		id: "google/gemini-4-neon",
		cost: "medium",
		speed: "medium",
		description: "Google's fast, mid-priced model for everyday work.",
		efforts: EFFORTS,
	},
	"Grok 4.7": {
		id: "x-ai/grok-4.7",
		cost: "medium",
		speed: "medium",
		description: "A flagship model at a mid-range price.",
		efforts: EFFORTS,
	},
	"Qwen4 Max": {
		id: "qwen/qwen4-max",
		cost: "low",
		speed: "medium",
		description: "Alibaba's flagship Qwen model, at a low price.",
		efforts: ["low", "high", "xhigh"],
	},
	"DeepSeek V4.1 Flash": {
		id: "deepseek/deepseek-v4.1-flash-1214",
		cost: "low",
		speed: "high",
		description: "The cheapest of these, for quick, simple edits.",
		efforts: ["low", "high"],
	},
} as const satisfies Record<string, LlmModelEntry>;
