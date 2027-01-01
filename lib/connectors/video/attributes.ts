import { disabledPluginsDef } from "../plugin-toggles";
import { AttributeSchema } from "../attributes/schema";
import {
	durationDef,
	loopDef,
	motionDef,
	OWN_MODEL_DEFS,
	resolutionDef,
	trimEndDef,
	trimStartDef,
	volumeDef,
} from "../attributes/common";
import { referenceImagesDef } from "../attributes/reference-images";
import { modelEntry } from "../models";
import type { ModelRef } from "../types";
import { continuityDef, startFrameDef } from "./start-frame";

export const videoAttributesFor = (model: ModelRef) => {
	const entry = modelEntry("video", model);
	return AttributeSchema.from([
		...OWN_MODEL_DEFS,
		startFrameDef,
		referenceImagesDef(entry.maxReferenceImages, true),
		continuityDef,
		disabledPluginsDef,
		resolutionDef(entry.resolutions),
		durationDef(entry),
		loopDef,
		volumeDef("10"),
		motionDef,
		trimStartDef,
		trimEndDef,
	]);
};
