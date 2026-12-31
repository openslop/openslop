import type { AssetKind } from "@/lib/canvas/assets";
import {
	draftedType,
	MEDIA_DRAFT_TYPES,
	type ContentType,
	type GeneratableType,
} from "@/lib/canvas/types";
import { fromKeys } from "@/lib/utils";
import { createArtStylePlugin } from "./image/plugins/art-style";
import { createImageAssetPlugin } from "./image/plugins/image-asset";
import { createReferenceImagesPlugin } from "./image/plugins/reference-images";
import { createCharacterAssetsPlugin } from "./plugins/character-assets";
import { createDimensionsPlugin } from "./plugins/dimensions";
import { createSpeakerVoicePlugin } from "./tts/plugins/speaker-voice";
import { createVideoOutputRulesPlugin } from "./video/plugins/output-rules";
import { createPreviousVisualPlugin } from "./video/plugins/previous-visual";
import type { ConnectorConfig, ConnectorPlugin } from "./types";
import { HttpVoiceConnector } from "./voice/connector";

/** What each generatable type adds to its connector: all a type does that another does not. */
export type ConnectorRegistry = Record<GeneratableType, ConnectorConfig>;

/** Runs first: a later plugin's words would make a blank prompt look written. */
const promptRequiredPlugin: ConnectorPlugin = {
	name: "prompt-required",
	transformPrompt(prompt) {
		if (!prompt) throw new Error("Enter a prompt first");
		return prompt;
	},
};

const visualPlugins = (type: "image" | "video"): ConnectorPlugin[] => [
	promptRequiredPlugin,
	createArtStylePlugin(),
	createCharacterAssetsPlugin({ voices: type === "video" }),
	createReferenceImagesPlugin(),
	createDimensionsPlugin(type),
];

const CONTENT = {
	speech: { plugins: [createSpeakerVoicePlugin()] },
	image: { plugins: visualPlugins("image") },
	video: {
		plugins: [
			...visualPlugins("video"),
			createPreviousVisualPlugin(),
			createVideoOutputRulesPlugin(),
		],
	},
	sound: {},
	music: {},
} satisfies Record<ContentType, ConnectorConfig>;

/** A draft generates on the plugins of the type it drafts. */
const DRAFTS = fromKeys(
	MEDIA_DRAFT_TYPES,
	(type) => CONTENT[draftedType(type)],
);

const imageAsset = (kind: AssetKind): ConnectorConfig => ({
	plugins: [
		createImageAssetPlugin(kind),
		createArtStylePlugin(),
		createReferenceImagesPlugin(),
		createDimensionsPlugin("image"),
	],
});

export const DEFAULT_CONNECTOR_REGISTRY: ConnectorRegistry = {
	...CONTENT,
	...DRAFTS,
	asset_avatar: imageAsset("character"),
	asset_location: imageAsset("location"),
	asset_prop: imageAsset("prop"),
	asset_voice: { Connector: HttpVoiceConnector },
};
