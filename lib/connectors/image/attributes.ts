import { z } from "zod";
import { Image } from "@/components/ui/icon";
import { AttributeSchema, type AttributeDef } from "../attributes/schema";
import { disabledPluginsDef } from "../plugin-toggles";
import {
	motionDef,
	OWN_MODEL_DEFS,
	resolutionDef,
	trimEndDef,
} from "../attributes/common";
import { referenceImagesDef } from "../attributes/reference-images";
import { modelEntry } from "../models";
import { imageFormats } from "./models";
import type { ModelRef } from "../types";
import type { ImageFormat } from "./enums";

const formatDef = (
	options: readonly [ImageFormat, ...ImageFormat[]],
): AttributeDef => ({
	key: "format",
	label: "Image format",
	edit: { kind: "enum", value: z.enum(options), icon: Image },
	default: options[0],
	perModel: true,
});

export function imageAttributesFor(model: ModelRef) {
	const entry = modelEntry("image", model);
	return AttributeSchema.from([
		...OWN_MODEL_DEFS,
		referenceImagesDef(entry.maxReferenceImages),
		disabledPluginsDef,
		resolutionDef(entry.resolutions),
		formatDef(imageFormats(entry)),
		motionDef,
		trimEndDef,
	]);
}
