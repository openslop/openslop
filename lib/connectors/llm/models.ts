import type { LlmModelEntry, ModelRef, ModelsByProvider } from "../types";
import { ANTHROPIC_LLM_MODELS } from "./anthropic/models";
import { OPENAI_LLM_MODELS } from "./openai/models";
import { OPENROUTER_LLM_MODELS } from "./openrouter/models";
import { OPENSLOP_LLM_MODELS } from "./openslop/models";

export const LLM_MODELS = {
	openslop: OPENSLOP_LLM_MODELS,
	anthropic: ANTHROPIC_LLM_MODELS,
	openai: OPENAI_LLM_MODELS,
	openrouter: OPENROUTER_LLM_MODELS,
} satisfies ModelsByProvider<LlmModelEntry>;

export const DEFAULT_LLM_MODEL: ModelRef = {
	provider: "openslop",
	model: "Claude Opus 5.5",
};
