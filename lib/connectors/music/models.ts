import type { ModelRef, ModelsByProvider, MusicModelEntry } from "../types";
import { ELEVENLABS_MUSIC_MODELS } from "./elevenlabs/models";
import { FAL_MUSIC_MODELS } from "./fal/models";
import { OPENSLOP_MUSIC_MODELS } from "./openslop/models";

export const MUSIC_MODELS = {
	openslop: OPENSLOP_MUSIC_MODELS,
	fal: FAL_MUSIC_MODELS,
	elevenlabs: ELEVENLABS_MUSIC_MODELS,
} satisfies ModelsByProvider<MusicModelEntry>;

export const DEFAULT_MUSIC_MODEL: ModelRef = {
	provider: "openslop",
	model: "Eleven Music v2.5",
};
