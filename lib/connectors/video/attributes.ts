import { AttributeSchema } from "../attributes/schema";
import {
	durationDef,
	loopDef,
	motionDef,
	modelRefDefs,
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
		...modelRefDefs(model),
		startFrameDef,
		continuityDef,
		uploadedFrameDef,
		{
			...referenceImagesDef,
			edit: { ...imagesEdit, continuity: true },
		},
		resolutionDef(resolutions),
		durationDef(maxDurationSec),
		loopDef,
		volumeDef("10"),
		motionDef,
		trimStartDef,
		trimEndDef,
	]);
};
