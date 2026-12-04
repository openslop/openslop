import type { LlmModelEntry, ModelRef, ModelsByProvider } from "../types";
import { ANTHROPIC_LLM_MODELS } from "./anthropic/models";
import { OPENAI_LLM_MODELS } from "./openai/models";
import { OPENSLOP_LLM_MODELS } from "./openslop/models";
import { DEFAULT_REASONING } from "./reasoning";

export const LLM_MODELS = {
	openslop: OPENSLOP_LLM_MODELS,
	anthropic: ANTHROPIC_LLM_MODELS,
	openai: OPENAI_LLM_MODELS,
} satisfies ModelsByProvider<LlmModelEntry>;

export const DEFAULT_LLM_MODEL: ModelRef = {
	provider: "openslop",
	model: "Claude Opus 5.5",
	reasoning: DEFAULT_REASONING,
};
