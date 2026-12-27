import { AttributeSchema } from "../attributes/schema";
import {
	durationDef,
	loopsDef,
	OWN_MODEL_DEFS,
	trimEndDef,
	trimStartDef,
	volumeDef,
} from "../attributes/common";
import { modelEntry } from "../models";
import type { ModelRef } from "../types";

const MIN_DURATION_SEC = 1;

export const sfxAttributesFor = (model: ModelRef) => {
	const { maxDurationSec } = modelEntry("sound", model);
	return AttributeSchema.from([
		...OWN_MODEL_DEFS,
		...(maxDurationSec ? [durationDef(maxDurationSec, MIN_DURATION_SEC)] : []),
		loopsDef,
		volumeDef("5"),
		trimStartDef,
		trimEndDef,
	]);
};
