import { z } from "zod";
import { DEFAULT_IMAGE_MODEL, IMAGE_MODELS } from "./image/models";
import { DEFAULT_LLM_MODEL, LLM_MODELS } from "./llm/models";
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
	type VideoGenerateParams,
	type VideoModelEntry,
	type VisualModelEntry,
} from "./types";
import { DEFAULT_VIDEO_MODEL, VIDEO_MODELS } from "./video/models";
import { DEFAULT_DURATION_SEC } from "@/lib/canvas/types";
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

function catalogEntry<T extends ConnectorType>(
	type: T,
	provider: Provider,
	model: string,
): ModelEntries[T] | undefined {
	const table = MODELS[type][provider];
	return table && Object.hasOwn(table, model) ? table[model] : undefined;
}

export const hasModel = (
	type: ConnectorType,
	pick: ModelPick | undefined,
): pick is ModelRef =>
	pick?.model !== undefined &&
	isProvider(pick.provider) &&
	catalogEntry(type, pick.provider, pick.model) !== undefined;

export function modelEntry<T extends ConnectorType>(
	type: T,
	ref: ModelRef,
): ModelEntries[T] {
	const entry = catalogEntry(type, ref.provider, ref.model);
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

export function entryById<E extends ModelEntry>(
	table: Record<string, E>,
	id: string,
): E {
	const entry = Object.values(table).find((candidate) => candidate.id === id);
	if (!entry) throw new Error(`No model has the id "${id}"`);
	return entry;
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

export function videoUsd(
	{ id, resolutions, usdPerSec }: VideoModelEntry,
	{
		duration = DEFAULT_DURATION_SEC,
		resolution = resolutions[0],
	}: Pick<VideoGenerateParams, "duration" | "resolution">,
): number {
	const rate = usdPerSec[resolution];
	if (rate === undefined)
		throw new Error(`No price for ${id} at ${resolution}`);
	return rate * duration;
}

export const sameModel = (a: ModelRef, b: ModelRef): boolean =>
	a.provider === b.provider && a.model === b.model;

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

export const connectorModelsSchema = z.record(z.string(), modelRefSchema);

export type ConnectorModels = z.infer<typeof connectorModelsSchema>;

/** Innermost first: the element's own pick beats these, and they beat the recommended model. */
const DEFAULT_SCOPES = ["project", "account"] as const;

export type DefaultScope = (typeof DEFAULT_SCOPES)[number];

export type ModelDefaults = Partial<Record<DefaultScope, ConnectorModels>>;

export type ModelSource = "element" | DefaultScope | "recommended";

export type DefaultSource = Exclude<ModelSource, "element">;

export function defaultModelFor(
	type: ConnectorType,
	defaults: ModelDefaults = {},
): ModelRef {
	return resolveModel(
		type,
		...DEFAULT_SCOPES.map((scope) => defaults[scope]?.[type]),
	);
}

/** Inherited while it matches what its scopes resolve to, the element's own pick once it diverges. */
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
	return (
		DEFAULT_SCOPES.find((scope) => hasModel(type, defaults[scope]?.[type])) ??
		"recommended"
	);
}

/** Whether any pin in a scope resolves to something other than the recommended model. */
export function differsFromRecommended(models: ConnectorModels): boolean {
	return CONNECTOR_TYPES.some(
		(type) =>
			!sameModel(resolveModel(type, models[type]), DEFAULT_MODELS[type]),
	);
}

export function resolveDefaultModels(
	defaults: ModelDefaults = {},
): ConnectorModels {
	return fromKeys(CONNECTOR_TYPES, (type) => defaultModelFor(type, defaults));
}
