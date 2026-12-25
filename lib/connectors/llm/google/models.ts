import type { LlmModelEntry } from "@/lib/connectors/types";

export const GOOGLE_LLM_MODELS = {
	"Gemini Carbon": {
		id: "gemini-4-carbon",
		cost: "high",
		speed: "low",
		description:
			"Google's strongest reasoning model, for the hardest writing and edits.",
		efforts: ["low", "medium", "high"],
	},
	"Gemini Neon": {
		id: "gemini-4-neon",
		cost: "medium",
		speed: "medium",
		description: "Frontier-level writing, finished fast.",
		efforts: ["low", "medium", "high", "xhigh"],
	},
	"Gemini Helium": {
		id: "gemini-helium",
		cost: "low",
		speed: "high",
		description: "Strong and quick, for many edits in a row.",
		efforts: ["minimal", "low", "medium", "high", "xhigh"],
	},
	"Gemini Hydrogen": {
		id: "gemini-4-hydrogen",
		cost: "low",
		speed: "medium",
		description: "Capable everyday writing at a low price.",
		efforts: ["low", "medium", "high", "xhigh"],
	},
	"Gemini 3.8 Flash": {
		id: "gemini-3.8-flash",
		cost: "low",
		speed: "high",
		description: "Google's newest Flash model, for quick, simple edits.",
		efforts: ["low", "medium", "high"],
	},
} as const satisfies Record<string, LlmModelEntry>;
