import { logo } from "../logos";
import { PROVIDERS, type Provider } from "./types";

/**
 * A brand mark. Marks drawn in one flat color are `masked`, so the icon paints
 * in the current text color and stays legible in both themes; marks that carry
 * their own plate or palette are drawn as-is.
 */
export type BrandMark = { src: string; masked: boolean };

export type ProviderMeta = {
	name: string;
	description: string;
	mark: BrandMark;
};

export type BYOKProviderMeta = ProviderMeta & {
	keysUrl: string;
	/** How to paste a key that isn't one plain token. */
	keyFormat?: string;
	/** Shown under the key field: what to paste and where to find it. */
	keyHint?: string;
};

/**
 * Every provider a generation can be routed through. `openslop` is the hosted
 * one and needs no key; the rest are the user's own, reached with the key they
 * store on their account.
 */
export const PROVIDER_CATALOG: Record<typeof HOSTED_PROVIDER, ProviderMeta> &
	Record<BYOKProvider, BYOKProviderMeta> = {
	openslop: {
		name: "OpenSlop",
		description: "Hosted models, included with your account. No key needed.",
		mark: { src: "/openslop-mark.svg", masked: true },
	},
	anthropic: {
		name: "Anthropic",
		description: "Claude models for scripting, editing and Sloppy's reasoning.",
		mark: { src: logo("claude").light, masked: false },
		keysUrl: "https://console.anthropic.com/settings/keys",
	},
	openai: {
		name: "OpenAI",
		description: "GPT models for scripting, editing and Sloppy's reasoning.",
		mark: { src: logo("openai").light, masked: true },
		keysUrl: "https://platform.openai.com/api-keys",
	},
	alibaba: {
		name: "Alibaba Cloud Model Studio",
		description: "Wan video generation, with sound and voices.",
		mark: { src: logo("alibaba").light, masked: false },
		keysUrl:
			"https://modelstudio.console.alibabacloud.com/ap-southeast-1/settings/api-key",
		keyFormat: "workspaceId:apiKey",
		keyHint:
			"Paste your workspace ID, a colon, then your API key. The workspace ID is the start of the API Host on Model Studio's Workspaces page.",
	},
	fal: {
		name: "fal.ai",
		description:
			"One key for the newest image, video, voice, sound and music models.",
		mark: { src: logo("fal").light, masked: true },
		keysUrl: "https://fal.ai/dashboard/keys",
	},
	runware: {
		name: "Runware",
		description: "Image and video generation across many open model families.",
		mark: { src: logo("runware").light, masked: false },
		keysUrl: "https://my.runware.ai/keys",
	},
	cartesia: {
		name: "Cartesia",
		description: "Low-latency speech with a large searchable voice library.",
		mark: { src: logo("cartesia").light, masked: true },
		keysUrl: "https://play.cartesia.ai/keys",
	},
	elevenlabs: {
		name: "ElevenLabs",
		description: "Sound effects and music generation from a text prompt.",
		mark: { src: logo("elevenlabs").light, masked: false },
		keysUrl: "https://elevenlabs.io/app/settings/api-keys",
	},
};

export const HOSTED_PROVIDER = "openslop" as const;

export type BYOKProvider = Exclude<Provider, typeof HOSTED_PROVIDER>;

export const isProvider = (value: string | undefined): value is Provider =>
	PROVIDERS.some((provider) => provider === value);

export const isByokProvider = (provider: Provider): provider is BYOKProvider =>
	provider !== HOSTED_PROVIDER;

export const BYOK_PROVIDERS = PROVIDERS.filter(isByokProvider);
