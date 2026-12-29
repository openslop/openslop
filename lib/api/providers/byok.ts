import "server-only";
import type { ValidationResult } from "@/lib/connectors/provider-key";
import type { BYOKProvider } from "@/lib/connectors/provider-catalog";
import { RunwareImage } from "@/lib/providers/image/runware";
import { BytePlusImage } from "@/lib/providers/image/byteplus";
import { AnthropicLLM } from "@/lib/providers/llm/anthropic";
import { OpenAILLM } from "@/lib/providers/llm/openai";
import { ElevenLabsMusic } from "@/lib/providers/music/elevenlabs";
import { FalMusic } from "@/lib/providers/music/fal";
import { ElevenLabsSFX } from "@/lib/providers/sfx/elevenlabs";
import { CartesiaSTT } from "@/lib/providers/stt/cartesia";
import { ElevenLabsSTT } from "@/lib/providers/stt/elevenlabs";
import { CartesiaTTS } from "@/lib/providers/tts/cartesia";
import type { ConnectorType } from "@/lib/connectors/types";
import type { Providers } from "@/lib/providers/types";
import { BytePlusVideo } from "@/lib/providers/video/byteplus";
import { FalVideo } from "@/lib/providers/video/fal";
import { RunwareVideo } from "@/lib/providers/video/runware";
import { readProviderKey, setKeyStatus } from "../provider-keys";

type VendorClass<K extends ConnectorType> = new (
	apiKey: string,
) => Providers[K];

/** Every vendor and what each of its classes serves, for both route families. */
const VENDORS: Record<
	BYOKProvider,
	Partial<{ [K in ConnectorType]: VendorClass<K> }>
> = {
	anthropic: { text: AnthropicLLM },
	openai: { text: OpenAILLM },
	fal: {
		music: FalMusic,
		video: FalVideo,
	},
	runware: { image: RunwareImage, video: RunwareVideo },
	byteplus: { image: BytePlusImage, video: BytePlusVideo },
	cartesia: { speech: CartesiaTTS, captions: CartesiaSTT },
	elevenlabs: {
		music: ElevenLabsMusic,
		sound: ElevenLabsSFX,
		captions: ElevenLabsSTT,
	},
};

export function vendorClass<K extends ConnectorType>(
	provider: BYOKProvider,
	type: K,
): VendorClass<K> {
	const Ctor = VENDORS[provider][type];
	if (!Ctor)
		throw new Error(`"${provider}" does not serve ${type} generations`);
	return Ctor;
}

export async function byokProviderFor<K extends ConnectorType>(
	userId: string,
	provider: BYOKProvider,
	type: K,
): Promise<Providers[K]> {
	const Ctor = vendorClass(provider, type);
	return new Ctor(await readProviderKey(userId, provider));
}

/**
 * Whether a key works, asked of the vendor itself. Any of a vendor's classes
 * can answer: an account stores one key per provider, and they all hold it.
 * A vendor that gives no answer throws, so the stored status is left alone.
 */
export async function validateKey(
	provider: BYOKProvider,
	key: string,
): Promise<ValidationResult> {
	const [Ctor] = Object.values(VENDORS[provider]);
	if (!Ctor) throw new Error(`No "${provider}" provider to check the key with`);
	return new Ctor(key).validate();
}

export async function verifyProviderKey(
	userId: string,
	provider: BYOKProvider,
	key: string,
): Promise<ValidationResult> {
	const result = await validateKey(provider, key);
	await setKeyStatus(userId, provider, result.ok ? "valid" : "invalid");
	return result;
}
