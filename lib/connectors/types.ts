import type { LanguageModelV4CallOptions } from "@ai-sdk/provider";
import type { Caption } from "@remotion/captions";
import { z } from "zod";
import type { IconComponent } from "@/components/ui/icon";
import {
	ContentTypeSchema,
	type CanvasElement,
	type EditableAssetType,
} from "@/lib/canvas/types";
import type { Dependency, Read } from "@/lib/generation/declare";
import type { MediaResolution } from "@/lib/project/aspect-ratio";
import type { voiceSearchParamsSchema } from "@/lib/project/types";
import type { CharacterSchema } from "@/lib/api/request-schema-fields";
import type { ImageFormat } from "./image/enums";
import { TTS_GENDERS, type TTSEmotion, type TTSSpeed } from "./tts/enums";

/** Every content type, and captions, which are read off its sound. */
export const ASSET_CONNECTOR_TYPES = [
	...ContentTypeSchema.options,
	"captions",
] as const;

export type AssetConnectorType = (typeof ASSET_CONNECTOR_TYPES)[number];

export const CONNECTOR_TYPES = [...ASSET_CONNECTOR_TYPES, "text"] as const;

export type ConnectorType = (typeof CONNECTOR_TYPES)[number];

export const PROVIDERS = [
	"openslop",
	"anthropic",
	"openai",
	"fal",
	"runware",
	"cartesia",
	"elevenlabs",
] as const;

export const ProviderSchema = z.enum(PROVIDERS);

export type Provider = (typeof PROVIDERS)[number];

/** How a model trades off against its siblings. Relative within a connector type, never absolute. */
export type Tier = "low" | "medium" | "high";

export type ModelMeta = {
	/** What a generation costs. Lower is cheaper. */
	cost: Tier;
	/** How quickly it returns. Higher is faster. */
	speed: Tier;
};

export type ModelEntry = ModelMeta & {
	/** The id the provider's own API takes. */
	id: string;
	description?: string;
};

/** A visual model also says which resolutions the vendor renders it at, its default first. */
export type VisualModelEntry = ModelEntry & {
	resolutions: readonly [MediaResolution, ...MediaResolution[]];
};

/** An image model may list the formats it returns, default first. Unlisted means the raster formats. */
export type ImageModelEntry = VisualModelEntry & {
	formats?: readonly [ImageFormat, ...ImageFormat[]];
	usdPerImage: number;
	usdPerReferenceImage?: number;
};

/** A video model also says the longest clip it generates in one go. */
export type VideoModelEntry = VisualModelEntry & {
	maxDurationSec: number;
	usdPerSec: Partial<Record<MediaResolution, number>>;
};

export type TtsModelEntry = ModelEntry & { usdPerCharacter: number };

export type SfxModelEntry = ModelEntry & { usdPerRun: number };

export type Effort = Exclude<
	LanguageModelV4CallOptions["reasoning"],
	"provider-default" | "none" | undefined
>;

/** A text model and the efforts it takes. */
export type LlmModelEntry = ModelEntry & {
	efforts: readonly [Effort, ...Effort[]];
};

/** A music model says when it sings lyrics written apart from its prompt, and its price when that is flat. */
export type MusicModelEntry = ModelEntry & {
	takesLyrics?: true;
	usdPerRun?: number;
};

/** What each connector type's catalog entries carry. */
export type ModelEntries = {
	text: LlmModelEntry;
	speech: TtsModelEntry;
	image: ImageModelEntry;
	video: VideoModelEntry;
	sound: SfxModelEntry;
	music: MusicModelEntry;
	captions: ModelEntry;
};

export type ModelTable = Record<string, ModelEntry>;

export type ModelsByProvider<E extends ModelEntry = ModelEntry> = Partial<
	Record<Provider, Record<string, E>>
>;

/** Names are only unique within a provider, so the pair is the identity everywhere. */
export type ModelRef = { provider: Provider; model: string };

export const MODEL_REF_KEYS = [
	"provider",
	"model",
] as const satisfies readonly (keyof ModelRef)[];

export type ModelPick = { provider?: string; model?: string };

/** A voice's preview at a URL anyone can fetch, and how long it plays. */
export const HostedVoicePreviewSchema = z.object({
	url: z.url({ error: "A hosted preview needs an HTTP(S) URL" }),
	durationSec: z
		.number()
		.positive({ error: "A hosted preview must say how long it plays" }),
});

export type HostedVoicePreview = z.infer<typeof HostedVoicePreviewSchema>;

export interface PluginContext {
	/** Keyed by the label each plugin declared them under. */
	dependencies?: Record<string, AssetResult>;
	/** What the node's plugins read, as its inputs recorded it. */
	reads?: Record<string, string>;
	/** Aborts when the caller cancels the generation. */
	signal?: AbortSignal;
}

/** Lets an element switch the whole plugin off; `asset` is the project asset it draws on. */
export type PluginToggle = {
	label: string;
	icon: IconComponent;
	offIcon: IconComponent;
	asset: EditableAssetType;
};

export interface ConnectorPlugin<TParams = unknown, TResult = unknown> {
	name: string;
	toggle?: PluginToggle;
	dependencies?: readonly Dependency[];
	/** The model the element generates on, when it is picked somewhere other than the element. */
	model?(element: CanvasElement, canvas: CanvasElement[]): ModelPick;
	reads?: readonly Read[];
	beforeGenerate?(
		params: TParams,
		ctx: PluginContext,
	): TParams | Promise<TParams>;
	afterGenerate?(
		result: TResult,
		ctx: PluginContext,
	): TResult | Promise<TResult>;
	transformPrompt?(
		prompt: string,
		ctx: PluginContext,
	): string | Promise<string>;
	onError?(error: unknown, ctx: PluginContext): void | Promise<void>;
}

export interface ConnectorConfig {
	plugins?: ConnectorPlugin[];
	/** Generates in place of the connector type's own class. */
	Connector?: ConnectorConstructor;
}

export type ConnectorConstructor = new (
	config: ResolvedConnectorConfig,
) => Connector;

export type ResolvedConnectorConfig = Pick<ConnectorConfig, "plugins"> & {
	model: ModelRef;
	projectId: string;
};

/**
 * The connector stamps its own model onto every generation, so a caller only
 * supplies what varies per call.
 */
export type ConnectorGenerateParams = Partial<ModelRef> & { prompt: string };

/** Remotion's caption, holding one word as its provider spelled it, never padded with spaces. */
export const CaptionSchema = z.object({
	text: z
		.string()
		.min(1, "A caption holds no word")
		.refine((text) => text === text.trim(), "A caption is never padded"),
	startMs: z.number(),
	endMs: z.number(),
	timestampMs: z.number().nullable(),
	confidence: z.number().nullable(),
}) satisfies z.ZodType<Caption>;

/** Words saved in an older shape load as none, so the clip opens uncaptioned. */
const WordsSchema = z.array(CaptionSchema).optional().catch(undefined);

export const AssetResultSchema = z.object({
	durationSec: z.number(),
	imageUrl: z.string().optional(),
	audioUrl: z.string().optional(),
	videoUrl: z.string().optional(),
	textTimestamps: WordsSchema,
	/** The words as generated, which a reset brings back. */
	originalTextTimestamps: WordsSchema,
	voiceId: z.string().optional(),
	/** The user supplied it rather than generating it. */
	uploaded: z.boolean().optional(),
	costUsd: z.number().optional(),
});

export type AssetResult = z.infer<typeof AssetResultSchema>;

export interface Connector {
	readonly type: AssetConnectorType;
	generate(
		params: ConnectorGenerateParams,
		ctx?: PluginContext,
	): Promise<unknown>;
}

export type MusicGenerateParams = ConnectorGenerateParams & {
	durationSeconds?: number;
	vocals?: string;
	lyrics?: string;
};

export type SFXGenerateParams = ConnectorGenerateParams & {
	durationSeconds?: number;
};

export type Character = z.infer<typeof CharacterSchema>;

export type ImageGenerateParams = ConnectorGenerateParams & {
	format?: ImageFormat;
	resolution?: MediaResolution;
	width?: number;
	height?: number;
	characterAssets?: Character[];
	referenceImages?: string[];
};

export type TTSGenerateParams = ConnectorGenerateParams & {
	voiceId?: string;
	name?: string;
	speed?: TTSSpeed;
	emotion?: TTSEmotion;
	format?: string;
};

/** The sound to turn into text, which the server requires. */
export type STTGenerateParams = ConnectorGenerateParams & {
	mediaUrl?: string;
};

export type SourcedSTTParams = STTGenerateParams & {
	mediaUrl: string;
};

export type STTResult = Pick<AssetResult, "durationSec"> & {
	textTimestamps: Caption[];
};

export type TTSResult = AssetResult &
	STTResult & { originalTextTimestamps: Caption[] };

/** A TTS request after its speaker's voice is resolved. */
export type VoicedTTSParams = TTSGenerateParams & { voiceId: string };

export const VoiceInfoSchema = z.object({
	id: z.string(),
	name: z.string(),
	language: z.string().optional(),
	gender: z.enum(TTS_GENDERS).optional(),
	accent: z.string().optional(),
	description: z.string(),
	/** Where the vendor keeps the voice's preview, behind its key; hear it through `voicePreview`. */
	previewUrl: z.string().optional(),
});

export type VoiceInfo = z.infer<typeof VoiceInfoSchema>;

export const VoiceSearchResponseSchema = z.object({
	voices: z.array(VoiceInfoSchema),
});

export type VoiceSearchResponse = z.infer<typeof VoiceSearchResponseSchema>;

export const VoicePreviewResponseSchema = z.object({
	preview: HostedVoicePreviewSchema,
});

export type VoicePreviewResponse = z.infer<typeof VoicePreviewResponseSchema>;

export type VoiceSearchParams = z.infer<typeof voiceSearchParamsSchema>;

export interface TTSConnector extends Connector {
	readonly type: "speech";
	generate(params: TTSGenerateParams): Promise<TTSResult>;
	searchVoices(params: VoiceSearchParams): Promise<VoiceInfo[]>;
	voicePreview(voiceId: string): Promise<HostedVoicePreview>;
}

export type VideoGenerateParams = ConnectorGenerateParams & {
	characterAssets?: Character[];
	referenceImages?: string[];
	/** The previous scene's opening and middle, which this one carries on from. */
	continuityFrames?: string[];
	frameImage?: string;
	duration?: number;
	resolution?: MediaResolution;
	width?: number;
	height?: number;
};
