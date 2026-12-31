import type { ModelRef, ModelsByProvider, VideoModelEntry } from "../types";
import { ALIBABA_VIDEO_MODELS } from "./alibaba/models";
import { FAL_VIDEO_MODELS } from "./fal/models";
import { OPENSLOP_VIDEO_MODELS } from "./openslop/models";
import { RUNWARE_VIDEO_MODELS } from "./runware/models";

export const VIDEO_MODELS = {
	openslop: OPENSLOP_VIDEO_MODELS,
	alibaba: ALIBABA_VIDEO_MODELS,
	fal: FAL_VIDEO_MODELS,
	runware: RUNWARE_VIDEO_MODELS,
} satisfies ModelsByProvider<VideoModelEntry>;

export const DEFAULT_VIDEO_MODEL: ModelRef = {
	provider: "openslop",
	model: "Seedance 2.6 Flash",
};
