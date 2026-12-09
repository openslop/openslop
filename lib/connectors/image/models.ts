import type { ImageModelEntry, ModelRef, ModelsByProvider } from "../types";
import { BYTEPLUS_IMAGE_MODELS } from "./byteplus/models";
import { RASTER_IMAGE_FORMATS } from "./enums";
import { OPENSLOP_IMAGE_MODELS } from "./openslop/models";
import { RUNWARE_IMAGE_MODELS } from "./runware/models";

export const IMAGE_MODELS = {
	openslop: OPENSLOP_IMAGE_MODELS,
	byteplus: BYTEPLUS_IMAGE_MODELS,
	runware: RUNWARE_IMAGE_MODELS,
} satisfies ModelsByProvider<ImageModelEntry>;

export const imageFormats = ({ formats }: ImageModelEntry) =>
	formats ?? RASTER_IMAGE_FORMATS;

export const DEFAULT_IMAGE_MODEL: ModelRef = {
	provider: "openslop",
	model: "Seedream 5 Lite",
};
