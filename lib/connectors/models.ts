import { z } from "zod";
import { DEFAULT_IMAGE_MODEL, IMAGE_MODELS } from "./image/models";
import { DEFAULT_LLM_MODEL, LLM_MODELS } from "./llm/models";
import { DEFAULT_REASONING, ReasoningLevelSchema } from "./llm/reasoning";
import { DEFAULT_MUSIC_MODEL, MUSIC_MODELS } from "./music/models";
import { isProvider } from "./provider-catalog";
import { DEFAULT_SFX_MODEL, SFX_MODELS } from "./sfx/models";
import { DEFAULT_STT_MODEL, STT_MODELS } from "./stt/models";
import { DEFAULT_TTS_MODEL, TTS_MODELS } from "./tts/models";
import {
	CONNECTOR_TYPES,
	type ConnectorType,
	type ModelEntries,
	type ModelEntry,
	type ModelPick,
	type ModelRef,
	type ModelsByProvider,
	type Provider,
	ProviderSchema,
	type VisualModelEntry,
} from "./types";
import { DEFAULT_VIDEO_MODEL, VIDEO_MODELS } from "./video/models";
import {
	ASPECT_RATIO_DIMENSIONS,
	type AspectRatio,
	type MediaResolution,
} from "@/lib/project/aspect-ratio";
import { fromKeys } from "@/lib/utils";

/**
 * Every model each connector type offers, by the provider serving it.
 */
export const MODELS: {
	[T in ConnectorType]: ModelsByProvider<ModelEntries[T]>;
} = {
	llm: LLM_MODELS,
	tts: TTS_MODELS,
	voice: TTS_MODELS,
	image: IMAGE_MODELS,
	video: VIDEO_MODELS,
	sfx: SFX_MODELS,
	music: MUSIC_MODELS,
	stt: STT_MODELS,
};

export const DEFAULT_MODELS: Record<ConnectorType, ModelRef> = {
	llm: DEFAULT_LLM_MODEL,
	tts: DEFAULT_TTS_MODEL,
	voice: DEFAULT_TTS_MODEL,
	image: DEFAULT_IMAGE_MODEL,
	video: DEFAULT_VIDEO_MODEL,
	sfx: DEFAULT_SFX_MODEL,
	music: DEFAULT_MUSIC_MODEL,
	stt: DEFAULT_STT_MODEL,
};

export const hasModel = (
	type: ConnectorType,
	pick: ModelPick | undefined,
): pick is ModelRef =>
	pick?.model !== undefined &&
	isProvider(pick.provider) &&
	MODELS[type][pick.provider]?.[pick.model] !== undefined;

export function modelEntry<T extends ConnectorType>(
	type: T,
	ref: ModelRef,
): ModelEntries[T] {
	const entry = MODELS[type][ref.provider]?.[ref.model];
	if (!entry)
		throw new Error(`"${ref.provider}" has no ${type} model "${ref.model}"`);
	return entry;
}

/** A request as the vendor's API takes it: the catalog pair swapped for the vendor's own model id. */
export type VendorParams<TReq> = Omit<TReq, "provider" | "model"> & {
	model: string;
};

export function vendorParams<TReq extends ModelRef>(
	type: ConnectorType,
	request: TReq,
): VendorParams<TReq> {
	const { provider, model, ...rest } = request;
	return { ...rest, model: modelEntry(type, { provider, model }).id };
}

/** The size a visual model renders at, at its default resolution unless one is named. */
export function renderSize(
	entry: VisualModelEntry,
	aspectRatio: AspectRatio,
	resolution: MediaResolution = entry.resolutions[0],
) {
	if (!entry.resolutions.includes(resolution))
		throw new Error(`${entry.id} cannot render ${resolution}`);
	return {
		resolution,
		...ASPECT_RATIO_DIMENSIONS[aspectRatio].sizes[resolution],
	};
}

export const sameModel = (a: ModelRef, b: ModelRef): boolean =>
	a.provider === b.provider && a.model === b.model;

export const samePin = (a: ModelPin, b: ModelPin): boolean =>
	sameModel(a, b) &&
	(a.reasoning ?? DEFAULT_REASONING) === (b.reasoning ?? DEFAULT_REASONING);

/** The first candidate the catalog knows, as a bare pair whatever else it carried. */
export function resolveModel(
	type: ConnectorType,
	...candidates: (ModelPick | undefined)[]
): ModelRef {
	const { provider, model } =
		candidates.find((pick) => hasModel(type, pick)) ?? DEFAULT_MODELS[type];
	return { provider, model };
}

export function listModels(type: ConnectorType): (ModelRef & ModelEntry)[] {
	return Object.entries(MODELS[type]).flatMap(([provider, table]) =>
		Object.entries(table).map(([model, entry]) => ({
			provider: provider as Provider,
			model,
			...entry,
		})),
	);
}

export function modalitiesFor(provider: Provider): ConnectorType[] {
	return CONNECTOR_TYPES.filter((type) => MODELS[type][provider] !== undefined);
}

export const modelRefSchema = z.object({
	provider: ProviderSchema,
	model: z.string(),
});

const modelPinSchema = modelRefSchema.extend({
	reasoning: ReasoningLevelSchema.optional().catch(undefined),
});

export type ModelPin = z.infer<typeof modelPinSchema>;

export const connectorModelsSchema = z.record(z.string(), modelPinSchema);

export type ConnectorModels = z.infer<typeof connectorModelsSchema>;

/**
 * The scopes a model default can come from, outermost last. An element's own
 * pick beats its project's, which beats the account's, which beats the model
 * OpenSlop recommends.
 */
export type ModelDefaults = {
	project?: ConnectorModels;
	account?: ConnectorModels;
};

export type ModelSource = "element" | "project" | "account" | "recommended";

export type DefaultSource = Exclude<ModelSource, "element">;

/** The reasoning level travels with the scope its model came from. */
export function defaultModelFor(
	type: ConnectorType,
	defaults: ModelDefaults = {},
): ModelPin {
	const { provider, model, reasoning }: ModelPin =
		[defaults.project?.[type], defaults.account?.[type]].find((candidate) =>
			hasModel(type, candidate),
		) ?? DEFAULT_MODELS[type];
	return reasoning ? { provider, model, reasoning } : { provider, model };
}

/**
 * Which scope a model came from. An element's stored model reads as inherited
 * while it still matches what its scopes resolve to, and as its own pick once
 * it diverges, so the badge can say where the choice was made without the
 * element having to record it.
 */
export function modelSourceFor(
	type: ConnectorType,
	model: ModelRef,
	defaults: ModelDefaults = {},
): ModelSource {
	if (!sameModel(model, defaultModelFor(type, defaults))) return "element";
	return defaultSourceFor(type, defaults);
}

export function defaultSourceFor(
	type: ConnectorType,
	defaults: ModelDefaults = {},
): DefaultSource {
	if (hasModel(type, defaults.project?.[type])) return "project";
	if (hasModel(type, defaults.account?.[type])) return "account";
	return "recommended";
}

/** Whether any pin in a scope resolves to something other than the recommended model at its default level. */
export function differsFromRecommended(models: ConnectorModels): boolean {
	return CONNECTOR_TYPES.some(
		(type) =>
			!samePin(
				defaultModelFor(type, { account: models }),
				DEFAULT_MODELS[type],
			),
	);
}

export function resolveDefaultModels(
	defaults: ModelDefaults = {},
): ConnectorModels {
	return fromKeys(CONNECTOR_TYPES, (type) => defaultModelFor(type, defaults));
}
