import { z } from "zod";
import { TOGGLE_OFF, TOGGLE_ON } from "@/lib/canvas/types";
import { IMAGE_FORMATS } from "@/lib/connectors/image/enums";
import { hasModel, listModels } from "@/lib/connectors/models";
import {
	isByokProvider,
	HOSTED_PROVIDER,
	type BYOKProvider,
} from "@/lib/connectors/provider-catalog";
import { TTS_SPEEDS } from "@/lib/connectors/tts/enums";
import type { ConnectorType, ModelRef } from "@/lib/connectors/types";
import {
	byokProviderField,
	optionalCharacterAssets,
	optionalContinuityFrames,
	optionalDurationSeconds,
	optionalFrameImage,
	optionalImageDimensions,
	optionalReferenceImages,
	optionalVideoDuration,
	optionalResolution,
	requiredVoiceId,
	rowId,
	storedUrl,
} from "./request-schema-fields";

const hostedModelNames = (
	type: ConnectorType,
	options?: { includeReplaced?: boolean },
) =>
	listModels(type, options)
		.filter(({ provider }) => !isByokProvider(provider))
		.map(({ model }) => model);

const byokModelNames = (type: ConnectorType) =>
	listModels(type)
		.filter(({ provider }) => isByokProvider(provider))
		.map(({ provider, model }) => `${provider}/${model}`);

export const hostedModel = (type: ConnectorType) =>
	z.object({
		provider: z.literal(HOSTED_PROVIDER).default(HOSTED_PROVIDER),
		model: z.enum(hostedModelNames(type, { includeReplaced: true }), {
			error: `Invalid model. Supported: ${hostedModelNames(type).join(", ")}`,
		}),
	});

export type BYOKModelRef = ModelRef & { provider: BYOKProvider };

export const byokModel = (type: ConnectorType): z.ZodType<BYOKModelRef> =>
	z
		.object({ provider: byokProviderField, model: z.string() })
		.refine((pick) => hasModel(type, pick), {
			error: `Invalid model. Supported: ${byokModelNames(type).join(", ")}`,
		});

export const bodySchema = <
	TModel extends ModelRef,
	TShape extends z.ZodRawShape,
>(
	model: z.ZodType<TModel>,
	shape: TShape,
) =>
	z
		.object(
			{
				prompt: z.string({ error: "prompt is required" }).min(1, {
					error: "prompt is required",
				}),
				projectId: rowId.optional(),
				...shape,
			},
			"Request body must be a JSON object",
		)
		.and(model);

export const IMAGE_FIELDS = {
	format: z.enum(IMAGE_FORMATS).optional(),
	...optionalResolution,
	...optionalImageDimensions,
	...optionalCharacterAssets,
	...optionalReferenceImages,
} as const;

export const VIDEO_FIELDS = {
	...optionalCharacterAssets,
	...optionalReferenceImages,
	...optionalContinuityFrames,
	...optionalFrameImage,
	...optionalVideoDuration,
	...optionalResolution,
	...optionalImageDimensions,
} as const;

export const TTS_FIELDS = {
	voiceId: requiredVoiceId,
	speed: z.enum(TTS_SPEEDS).optional(),
	volume: z.number().optional(),
	emotion: z.string().optional(),
	format: z.string().optional(),
} as const;

export const AUDIO_FIELDS = optionalDurationSeconds;

export const MUSIC_FIELDS = {
	...AUDIO_FIELDS,
	lyrics: z.enum([TOGGLE_OFF, TOGGLE_ON]).optional(),
} as const;

/** Speech to text reads its media alone, so it takes no prompt. */
export const STT_FIELDS = {
	prompt: z.string().default(""),
	mediaUrl: storedUrl("mediaUrl"),
} as const;
