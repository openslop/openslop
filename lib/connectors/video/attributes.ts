import { excludedAdditionsDef } from "../attributes/prompt-additions";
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
import { imagesEdit, referenceImagesDef } from "../attributes/reference-images";
import { modelEntry } from "../models";
import type { ModelRef } from "../types";
import { continuityDef, startFrameDef, uploadedFrameDef } from "./start-frame";

export const videoAttributesFor = (model: ModelRef) => {
	const { resolutions, maxDurationSec } = modelEntry("video", model);
	return AttributeSchema.from([
		...OWN_MODEL_DEFS,
		startFrameDef,
		continuityDef,
		uploadedFrameDef,
		{
			...referenceImagesDef,
			edit: { ...imagesEdit, continuity: true },
		},
		excludedAdditionsDef,
		resolutionDef(resolutions),
		durationDef(maxDurationSec),
		loopDef,
		volumeDef("10"),
		motionDef,
		trimStartDef,
		trimEndDef,
	]);
};
