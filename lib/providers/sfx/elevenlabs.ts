import type { SfxModelId } from "@elevenlabs/elevenlabs-js/api";
import type { VendorParams } from "@/lib/connectors/models";
import type { SFXGenerateParams } from "@/lib/connectors/types";
import { BaseElevenLabsAudio, ELEVENLABS_OUTPUT_FORMAT } from "../elevenlabs";
import type { SFXProvider } from "../types";

type SFXRequest = VendorParams<SFXGenerateParams>;

/** The Scale plan is $299 for 9,000 generations. */
const USD_PER_GENERATION = 299 / 9000;

export class ElevenLabsSFX
	extends BaseElevenLabsAudio<SFXRequest>
	implements SFXProvider
{
	protected readonly blobConfig = { type: "sfx", provider: "elevenlabs" };

	protected costUsd() {
		return USD_PER_GENERATION;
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
