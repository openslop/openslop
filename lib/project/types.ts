import { z } from "zod";
import {
	TTS_ACCENTS,
	TTS_AGES,
	TTS_GENDERS,
	TTS_LANGUAGES,
	TTS_PITCHES,
} from "@/lib/connectors/tts/enums";
import { modelRefSchema } from "@/lib/connectors/models";
import { AUTO_LANGUAGE, LANGUAGE_CHOICES } from "./language";
import { DEFAULT_VIDEO_FORMAT, VIDEO_FORMAT_CHOICES } from "./video-format";
import { DEFAULT_VIDEO_LENGTH, VIDEO_LENGTHS } from "./video-length";

const optionalString = z.string().min(1).optional().catch(undefined);

export const languageSchema = z.enum(TTS_LANGUAGES).optional().catch(undefined);

const voiceTraitsSchema = z.object({
	gender: z.enum(TTS_GENDERS).optional().catch(undefined),
	age: z.enum(TTS_AGES).optional().catch(undefined),
	pitch: z.enum(TTS_PITCHES).optional().catch(undefined),
	accent: z.enum(TTS_ACCENTS).optional().catch(undefined),
	description: optionalString,
	language: languageSchema,
});

export const VoiceSchema = voiceTraitsSchema.extend({
	pickedVoiceId: optionalString,
	provider: modelRefSchema.shape.provider.optional().catch(undefined),
	model: optionalString,
});

/** What describes a voice, as opposed to identifying one, in reading order. */
export const VOICE_TRAITS = [
	"gender",
	"age",
	"pitch",
	"accent",
	"language",
	"description",
] as const satisfies readonly (keyof z.infer<typeof voiceTraitsSchema>)[];

export const voiceSearchParamsSchema = voiceTraitsSchema.extend({
	query: optionalString,
	name: optionalString,
	limit: z.coerce.number().int().positive().optional().catch(undefined),
});

export type Voice = z.infer<typeof VoiceSchema>;

export const ScriptSettingsSchema = z.object({
	language: z.enum(LANGUAGE_CHOICES).catch(AUTO_LANGUAGE),
	length: z.enum(VIDEO_LENGTHS).catch(DEFAULT_VIDEO_LENGTH),
	format: z.enum(VIDEO_FORMAT_CHOICES).catch(DEFAULT_VIDEO_FORMAT),
	template: optionalString,
});

export type ScriptSettings = z.infer<typeof ScriptSettingsSchema>;

export type DeepPartial<T> = T extends object
	? { [K in keyof T]?: DeepPartial<T[K]> }
	: T;
