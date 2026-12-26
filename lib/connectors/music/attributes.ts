import { Mic, MicOff } from "@/components/ui/icon";
import { TOGGLE_OFF } from "@/lib/canvas/types";
import { type AttributeDef, AttributeSchema } from "../attributes/schema";
import {
	loopsDef,
	modelRefDefs,
	toggleValue,
	trimEndDef,
	trimStartDef,
	volumeDef,
} from "../attributes/common";
import type { ModelRef } from "../types";

export const lyricsDef: AttributeDef = {
	key: "lyrics",
	label: "Lyrics",
	edit: {
		kind: "toggle",
		value: toggleValue,
		off: { icon: MicOff, label: "Instrumental" },
		on: { icon: Mic, label: "With lyrics" },
	},
	default: TOGGLE_OFF,
};

export const musicAttributesFor = (model: ModelRef) =>
	AttributeSchema.from([
		...modelRefDefs(model),
		lyricsDef,
		loopsDef,
		volumeDef("10"),
		trimStartDef,
		trimEndDef,
	]);
