import type { LlmModelEntry, ModelRef, ModelsByProvider } from "../types";
import { ANTHROPIC_LLM_MODELS } from "./anthropic/models";
import { OPENSLOP_LLM_MODELS } from "./openslop/models";

export const LLM_MODELS = {
	openslop: OPENSLOP_LLM_MODELS,
	anthropic: ANTHROPIC_LLM_MODELS,
} satisfies ModelsByProvider<LlmModelEntry>;

export const DEFAULT_LLM_MODEL: ModelRef = {
	provider: "openslop",
	model: "Claude Opus 5.5 (Medium)",
};
