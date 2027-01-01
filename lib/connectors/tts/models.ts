import type { ModelRef, ModelsByProvider, TtsModelEntry } from "../types";
import { CARTESIA_TTS_MODELS } from "./cartesia/models";
import { OPENSLOP_TTS_MODELS } from "./openslop/models";

export const TTS_MODELS = {
	openslop: OPENSLOP_TTS_MODELS,
	cartesia: CARTESIA_TTS_MODELS,
} satisfies ModelsByProvider<TtsModelEntry>;

export const DEFAULT_TTS_MODEL: ModelRef = {
	provider: "openslop",
	model: "Sonic 3.6",
};
