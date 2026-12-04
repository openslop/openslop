import type { LlmModelEntry } from "@/lib/connectors/types";

// The SDK maps minimal onto low for adaptive effort.
const EFFORT = ["low", "medium", "high", "xhigh"] as const;

export const ANTHROPIC_LLM_MODELS = {
	"Claude Fable 5.2": {
		id: "claude-fable-5-2",
		cost: "high",
		speed: "low",
		description:
			"Anthropic's most capable model, for the hardest long-form work.",
		reasoningLevels: EFFORT,
	},
	"Claude Opus 5.5": {
		id: "claude-opus-5-5",
		cost: "high",
		speed: "low",
		description: "Best for the strongest writing and storytelling.",
		reasoningLevels: EFFORT,
	},
	"Claude Opus 5": {
		id: "claude-opus-5",
		cost: "high",
		speed: "low",
		description: "Best for the strongest writing and storytelling.",
		reasoningLevels: EFFORT,
	},
	"Claude Sonnet 5.5": {
		id: "claude-sonnet-5-5",
		cost: "medium",
		speed: "medium",
		description:
			"A balance of writing quality and speed for everyday script work.",
		reasoningLevels: EFFORT,
	},
	"Claude Sonnet 5": {
		id: "claude-sonnet-5",
		cost: "medium",
		speed: "medium",
		description:
			"A balance of writing quality and speed for everyday script work.",
		reasoningLevels: EFFORT,
	},
	"Claude Haiku 5.5": {
		id: "claude-haiku-5-5",
		cost: "low",
		speed: "high",
		description:
			"Best for quick, simple edits where speed matters more than polish.",
		reasoningLevels: EFFORT,
	},
	"Claude Haiku 4.5": {
		id: "claude-haiku-4-5-20251001",
		cost: "low",
		speed: "high",
		description:
			"Best for quick, simple edits where speed matters more than polish.",
		// A thinking budget rather than effort, so minimal differs from low.
		reasoningLevels: ["minimal", "low", "medium", "high", "xhigh"],
	},
} as const satisfies Record<string, LlmModelEntry>;
