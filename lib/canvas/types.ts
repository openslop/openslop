import type { BaseEditor } from "slate";
import type { HistoryEditor } from "slate-history";
import type { ReactEditor } from "slate-react";
import range from "lodash/range";
import { z } from "zod";
import type { ConnectorModels } from "@/lib/connectors/models";
import { clamp, keysOf } from "@/lib/utils";

export type ResultKind = "image" | "video" | "audio";

export type VisualKind = Exclude<ResultKind, "audio">;

/** How an element behaves on the rendered timeline. An overlay holds the screen for as long as it plays. */
export type ElementRole = "foreground" | "background" | "overlay" | "effect";

export type LayerType = "audio" | "visual";

/** What every element type declares. */
type ElementSpec = {
	/** The content type an asset generates on. Content generates on its own. */
	connector?: ContentType;
	outputKind?: ResultKind;
	/** Generates on another element's model instead: speech speaks on its voice's. */
	ownsModel?: false;
};

/** The presentation-free facts about a content type. Its look lives in the canvas's `ELEMENT_CONFIGS`. */
export type ContentSpec = Omit<ElementSpec, "connector"> & {
	outputKind: ResultKind;
	role: ElementRole;
	layer: LayerType;
	captionable?: true;
};

export const CONTENT_TYPES = {
	speech: {
		outputKind: "audio",
		role: "overlay",
		layer: "audio",
		captionable: true,
		ownsModel: false,
	},
	image: {
		outputKind: "image",
		role: "foreground",
		layer: "visual",
	},
	video: {
		outputKind: "video",
		role: "foreground",
		layer: "visual",
		captionable: true,
	},
	sound: {
		outputKind: "audio",
		role: "effect",
		layer: "audio",
	},
	music: {
		outputKind: "audio",
		role: "background",
		layer: "audio",
		captionable: true,
	},
} as const satisfies Record<string, ContentSpec>;

export type ContentType = keyof typeof CONTENT_TYPES;

export const isCaptionable = (type: ContentType): boolean => {
	const spec: ContentSpec = CONTENT_TYPES[type];
	return spec.captionable === true;
};

/** A file of this kind can be captioned when some element that makes that kind is. */
export const isKindCaptionable = (kind: ResultKind): boolean =>
	keysOf(CONTENT_TYPES).some(
		(type) => CONTENT_TYPES[type].outputKind === kind && isCaptionable(type),
	);

export const ContentTypeSchema = z.enum(keysOf(CONTENT_TYPES));

export const DURATION_MIN = 4;

/** Every whole second up to the longest a model generates. */
export const durationOptions = (
	maxSec: number,
	minSec = DURATION_MIN,
): string[] => range(minSec, maxSec + 1).map(String);

/** The longest most video models generate in one go. */
export const STANDARD_MAX_DURATION_SEC = 15;

export const DEFAULT_DURATION = "10";
export const DEFAULT_DURATION_SEC = Number(DEFAULT_DURATION);

/** The shortest option that still covers `seconds`, or the longest the model has. */
export const snapDurationUp = (seconds: number, maxSec: number): number =>
	clamp(Math.ceil(seconds), DURATION_MIN, maxSec);

export const VOLUME_OPTIONS = range(0, 11).map(String);

export const LOOPS_MIN = 1;
export const LOOPS_RULE = `A whole number, ${LOOPS_MIN} or more.`;

export const DEFAULT_LOOPS = "1";

export const TOGGLE_ON = "true";
export const TOGGLE_OFF = "false";

export const isToggleOn = (value: string | undefined): boolean =>
	value === TOGGLE_ON;

export const SCENE_TYPE = "scene" as const;

/** What the Media panel makes outside any scene, each on its own draft. */
export const MEDIA_CONTENT_TYPES = [
	"image",
	"video",
	"music",
] as const satisfies readonly ContentType[];

export type MediaContentType = (typeof MEDIA_CONTENT_TYPES)[number];

export type MediaDraftType = `asset_media_${MediaContentType}`;

export const mediaDraftTypeOf = <T extends MediaContentType>(
	type: T,
): `asset_media_${T}` => `asset_media_${type}`;

type MediaDraftSpecs = {
	[T in MediaContentType as `asset_media_${T}`]: { connector: T };
};

export const MEDIA_DRAFT_TYPES = MEDIA_CONTENT_TYPES.map(mediaDraftTypeOf);

/** A media draft generates exactly like the content type it drafts. */
const MEDIA_DRAFT_SPECS = Object.fromEntries(
	MEDIA_CONTENT_TYPES.map((type) => [
		mediaDraftTypeOf(type),
		{ connector: type },
	]),
) as MediaDraftSpecs;

/** An asset with a connector generates like content does. */
export const ASSET_TYPES = {
	asset_avatar: { connector: "image", outputKind: "image" },
	asset_location: { connector: "image", outputKind: "image" },
	asset_prop: { connector: "image", outputKind: "image" },
	asset_voice: { connector: "speech" },
	asset_style: {},
	asset_references: {},
	...MEDIA_DRAFT_SPECS,
} as const satisfies Record<`asset_${string}`, ElementSpec>;

export type AssetType = keyof typeof ASSET_TYPES;

/** The assets every scene draws on; a media draft feeds nothing. */
export type ProjectAssetType = Exclude<AssetType, MediaDraftType>;

/** The assets with a dialog of their own. */
export type EditableAssetType = Exclude<ProjectAssetType, "asset_references">;

export const isMediaDraftType = (type: string): type is MediaDraftType =>
	Object.hasOwn(MEDIA_DRAFT_SPECS, type);

export const draftedType = (type: MediaDraftType): MediaContentType =>
	MEDIA_DRAFT_SPECS[type].connector;

export type ElementType = ContentType | AssetType;

/** Enough of an element to address its generation: which one, and what kind. */
export type ElementRef = { id: string; type: ElementType };

export const ELEMENT_TYPES: Record<ElementType, ElementSpec> = {
	...CONTENT_TYPES,
	...ASSET_TYPES,
};

type Specs = typeof CONTENT_TYPES & typeof ASSET_TYPES;

type NonGeneratableType = "asset_style" | "asset_references";

export type GeneratableType = Exclude<ElementType, NonGeneratableType>;

/** Whether a new element of this type stores a model of its own. */
export const ownsModel = (type: ElementType): boolean =>
	ELEMENT_TYPES[type].ownsModel !== false;

export const isContentType = (type: string): type is ContentType =>
	Object.hasOwn(CONTENT_TYPES, type);

/** What a type generates on: content on itself, an asset on what it names, a non-generatable asset on nothing. */
export function connectorOf(type: GeneratableType): ContentType;
export function connectorOf(type: ElementType): ContentType | undefined;
export function connectorOf(type: ElementType) {
	return isContentType(type) ? type : ELEMENT_TYPES[type].connector;
}

export type OutputType = {
	[T in ElementType]: Specs[T] extends { outputKind: ResultKind } ? T : never;
}[ElementType];

/** The kind of media a type makes. */
export function outputKindOf(type: OutputType): ResultKind;
export function outputKindOf(type: ElementType) {
	return ELEMENT_TYPES[type].outputKind;
}

export const isGeneratable = (
	element: CanvasElement,
): element is GeneratableElement => connectorOf(element.type) !== undefined;

export const ElementTypeSchema = z.enum(keysOf(ELEMENT_TYPES));

export const AssetTypeSchema = z.enum(keysOf(ASSET_TYPES));

export type CanvasEditor = BaseEditor &
	HistoryEditor &
	ReactEditor & {
		id?: string;
		/** Resolved per call, since the project's and account's pins change mid-session. */
		defaultModels: () => ConnectorModels;
	};

export type SplitAttributes = {
	generationAttributes?: Record<string, string>;
	layoutAttributes?: Record<string, string>;
};

export const NAME_REF_TYPE = "name_ref" as const;

export type NameRefElement = {
	id: string;
	type: typeof NAME_REF_TYPE;
	name: string;
	children: CanvasText[];
};

export type ElementOf<T extends ElementType> = SplitAttributes & {
	id: string;
	type: T;
	children: (CanvasText | NameRefElement)[];
};

export type ContentElement = ElementOf<ContentType>;

export type AssetElement<T extends AssetType = AssetType> = ElementOf<T>;

export type CanvasElement = ContentElement | AssetElement;

export type GeneratableElement = ElementOf<GeneratableType>;

export type Scene = {
	id: string;
	type: typeof SCENE_TYPE;
	children: ContentElement[];
};

export type CanvasBlock = Scene | CanvasElement;

type CanvasText = {
	id: string;
	text: string;
};

declare module "slate" {
	interface CustomTypes {
		Editor: CanvasEditor;
		Element: CanvasBlock | NameRefElement;
		Text: CanvasText;
	}
}
