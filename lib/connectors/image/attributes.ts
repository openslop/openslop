import { excludedAdditionsDef } from "../attributes/prompt-additions";
import { AttributeSchema } from "../attributes/schema";
import {
	formatDef,
	motionDef,
	OWN_MODEL_DEFS,
	resolutionDef,
	trimEndDef,
} from "../attributes/common";
import { referenceImagesDef } from "../attributes/reference-images";
import { modelEntry } from "../models";
import { imageFormats } from "./models";
import type { ModelRef } from "../types";

export function imageAttributesFor(model: ModelRef) {
	const entry = modelEntry("image", model);
	return AttributeSchema.from([
		...OWN_MODEL_DEFS,
		referenceImagesDef,
		excludedAdditionsDef,
		resolutionDef(entry.resolutions),
		formatDef(imageFormats(entry)),
		motionDef,
		trimEndDef,
	]);
}
