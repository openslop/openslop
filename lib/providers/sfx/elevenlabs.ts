import type { SfxModelId } from "@elevenlabs/elevenlabs-js/api";
import type { VendorParams } from "@/lib/connectors/models";
import { ELEVENLABS_SFX_MODELS } from "@/lib/connectors/sfx/elevenlabs/models";
import type { SFXGenerateParams } from "@/lib/connectors/types";
import { BaseElevenLabsAudio, ELEVENLABS_OUTPUT_FORMAT } from "../elevenlabs";
import type { SFXProvider } from "../types";

type SFXRequest = VendorParams<SFXGenerateParams>;

export class ElevenLabsSFX
	extends BaseElevenLabsAudio<SFXRequest>
	implements SFXProvider
{
	protected readonly blobConfig = { type: "sfx", provider: "elevenlabs" };

	protected costUsd(_durationSec: number, { model }: SFXRequest) {
		const entry = Object.values(ELEVENLABS_SFX_MODELS).find(
			({ id }) => id === model,
		);
		if (!entry)
			throw new Error(`ElevenLabs has no sound effect model "${model}"`);
		return entry.usdPerRun;
	}

	protected requestStream(params: SFXRequest) {
		return this.client.textToSoundEffects.convert({
			text: params.prompt,
			durationSeconds: params.durationSeconds,
			modelId: params.model as SfxModelId,
			outputFormat: ELEVENLABS_OUTPUT_FORMAT,
		});
	}
}
