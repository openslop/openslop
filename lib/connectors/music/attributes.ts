import { Music, UserOverdub } from "@/components/ui/icon";
import { TOGGLE_OFF } from "@/lib/canvas/types";
import { type AttributeDef, AttributeSchema } from "../attributes/schema";
import {
	loopsDef,
	OWN_MODEL_DEFS,
	toggleValue,
	trimEndDef,
	trimStartDef,
	volumeDef,
} from "../attributes/common";
import { modelEntry } from "../models";
import type { ModelRef } from "../types";

export const vocalsDef: AttributeDef = {
	key: "vocals",
	label: "Vocals",
	edit: {
		kind: "toggle",
		value: toggleValue,
		off: { icon: Music, label: "Instrumental" },
		on: { icon: UserOverdub, label: "With vocals" },
	},
	default: TOGGLE_OFF,
	perModel: true,
};

export const lyricsDef: AttributeDef = {
	key: "lyrics",
	label: "Lyrics",
	edit: {
		kind: "text",
		icon: UserOverdub,
		placeholder: "The words to sing. Leave empty for an instrumental.",
		rows: 8,
	},
	perModel: true,
};

export const musicAttributesFor = (model: ModelRef) =>
	AttributeSchema.from([
		...OWN_MODEL_DEFS,
		modelEntry("music", model).takesLyrics ? lyricsDef : vocalsDef,
		loopsDef,
		volumeDef("10"),
		trimStartDef,
		trimEndDef,
	]);
