import type { ModelRef, ModelsByProvider, SfxModelEntry } from "../types";
import { ELEVENLABS_SFX_MODELS } from "./elevenlabs/models";
import { OPENSLOP_SFX_MODELS } from "./openslop/models";

export const SFX_MODELS = {
	openslop: OPENSLOP_SFX_MODELS,
	elevenlabs: ELEVENLABS_SFX_MODELS,
} satisfies ModelsByProvider<SfxModelEntry>;

export const DEFAULT_SFX_MODEL: ModelRef = {
	provider: "openslop",
	model: "Eleven Text to Sound v3",
};
