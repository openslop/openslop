import { dedent } from "@/lib/dedent";
import { z } from "zod";
import { Voice } from "@/components/ui/icon";
import { TTS_GENDERS, TTS_LANGUAGES } from "@/lib/connectors/tts/enums";
import { VoiceInfoSchema } from "@/lib/connectors/types";
import { defineTool } from "./define-tool";

const MAX_VOICES = 10;

export const searchVoices = defineTool({
	description: dedent`
	  Search the voices an asset_voice can speak with, best match first. To use one, set its id
	  as the asset_voice's pickedVoiceId with edit_script. A picked voice overrides the traits
	  and only works on the model it was found on, so when you change either, drop it with a set
	  op that makes pickedVoiceId null.
	`,
	input: z.object({
		name: z
			.string()
			.describe(
				"The name of the asset_voice to find a voice for, on the canvas or about to be added.",
			),
		query: z
			.string()
			.optional()
			.describe(
				"How it should sound (age, pitch, accent, tone), or what the voice is called.",
			),
		gender: z.enum(TTS_GENDERS).optional().describe("Set it when you know it."),
		language: z
			.enum(TTS_LANGUAGES)
			.optional()
			.describe("The language of the voice's lines."),
	}),
	output: z.array(VoiceInfoSchema.omit({ previewUrl: true })),
	icon: Voice,
	label: ({ name }) =>
		name ? `Searching voices for ${name}` : "Searching voices",
	execute: async ({ name, ...filters }, ctx) => {
		const voices = await ctx.searchVoices(name, {
			...filters,
			limit: MAX_VOICES,
		});
		return voices.map(({ previewUrl: _, ...voice }) => voice);
	},
	retention: "latest",
});
