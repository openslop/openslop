import { z } from "zod";
import {
	Globe,
	Hourglass,
	Translate,
	User,
	Waveform,
	type IconComponent,
} from "@/components/ui/icon";
import { modelRefDefs, nameDef } from "../attributes/common";
import { AttributeSchema } from "../attributes/schema";
import type { ModelRef } from "../types";
import {
	TTS_ACCENTS,
	TTS_AGES,
	TTS_GENDERS,
	TTS_LANGUAGES,
	TTS_PITCHES,
} from "../tts/enums";

const trait = (
	key: string,
	label: string,
	options: readonly string[],
	icon: IconComponent,
) => ({
	key,
	label,
	edit: { kind: "enum" as const, value: z.enum(options), icon },
});

/** A voice is described by its traits; the voice they find is picked beside them. */
export const voiceAttributesFor = (model: ModelRef) =>
	AttributeSchema.from([
		nameDef,
		...modelRefDefs(model),
		trait("gender", "Gender", TTS_GENDERS, User),
		trait("language", "Language", TTS_LANGUAGES, Translate),
		trait("age", "Age", TTS_AGES, Hourglass),
		trait("pitch", "Pitch", TTS_PITCHES, Waveform),
		trait("accent", "Accent", TTS_ACCENTS, Globe),
		{
			key: "description",
			label: "Description",
			edit: { kind: "text", placeholder: "How the voice sounds", rows: 2 },
		},
		{ key: "pickedVoiceId", label: "Picked voice" },
	]);
