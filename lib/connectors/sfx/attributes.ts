import { AttributeSchema } from "../attributes/schema";
import {
	loopsDef,
	modelRefDefs,
	trimEndDef,
	trimStartDef,
	volumeDef,
} from "../attributes/common";
import type { ModelRef } from "../types";

export const soundAttributesFor = (model: ModelRef) =>
	AttributeSchema.from([
		...modelRefDefs(model),
		loopsDef,
		volumeDef("5"),
		trimStartDef,
		trimEndDef,
	]);
