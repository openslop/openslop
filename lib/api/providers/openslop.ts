import "server-only";
import memoize from "lodash/memoize";
import { MODELS, modelEntry } from "@/lib/connectors/models";
import {
	BYOK_PROVIDERS,
	type BYOKProvider,
	HOSTED_PROVIDER,
} from "@/lib/connectors/provider-catalog";
import { MockImage } from "@/lib/providers/image/mock";
import { MockLLM } from "@/lib/providers/llm/mock";
import { MockMusic } from "@/lib/providers/music/mock";
import { MockSFX } from "@/lib/providers/sfx/mock";
import { MockSTT } from "@/lib/providers/stt/mock";
import { MockTTS } from "@/lib/providers/tts/mock";
import type { ConnectorType } from "@/lib/connectors/types";
import type { Providers } from "@/lib/providers/types";
import { MockVideo } from "@/lib/providers/video/mock";
import { vendorClass } from "./byok";

const HOSTED_KEYS: Record<BYOKProvider, string> = {
	anthropic: "ANTHROPIC_API_KEY",
	openrouter: "OPENROUTER_API_KEY",
	openai: "OPENAI_API_KEY",
	fal: "FAL_API_KEY",
	runware: "RUNWARE_API_KEY",
	cartesia: "CARTESIA_API_KEY",
	elevenlabs: "ELEVENLABS_API_KEY",
};

const MOCKS: { [K in ConnectorType]: new () => Providers[K] } = {
	text: MockLLM,
	speech: MockTTS,
	image: MockImage,
	video: MockVideo,
	sound: MockSFX,
	music: MockMusic,
	captions: MockSTT,
};

/** A hosted model is picked from its vendor's table, so the vendor serves the same id under the same name. */
function hostedVendor(type: ConnectorType, model: string): BYOKProvider {
	const entry = modelEntry(type, { provider: HOSTED_PROVIDER, model });
	const vendor = BYOK_PROVIDERS.find(
		(p) => MODELS[type][p]?.[model]?.id === entry.id,
	);
	if (!vendor) throw new Error(`No vendor serves hosted ${type} "${model}"`);
	return vendor;
}

const buildHosted = memoize(
	(type: ConnectorType, model: string): Providers[ConnectorType] => {
		const vendor = hostedVendor(type, model);
		const apiKey = process.env[HOSTED_KEYS[vendor]];
		return apiKey ? new (vendorClass(vendor, type))(apiKey) : new MOCKS[type]();
	},
	(type, model) => `${type}:${model}`,
);

export function hostedProviderFor<K extends ConnectorType>(
	type: K,
	model: string,
): Providers[K] {
	return buildHosted(type, model) as Providers[K];
}
