import type { SfxModelId } from "@elevenlabs/elevenlabs-js/api";
import { entryById, type VendorParams } from "@/lib/connectors/models";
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
		return entryById(ELEVENLABS_SFX_MODELS, model).usdPerRun;
	}

	// A requested length bills by the second, so ElevenLabs always picks it.
	protected requestStream(params: SFXRequest) {
		return this.client.textToSoundEffects.convert({
			text: params.prompt,
			modelId: params.model as SfxModelId,
			outputFormat: ELEVENLABS_OUTPUT_FORMAT,
		});
	}
}
