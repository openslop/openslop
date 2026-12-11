import pick from "lodash/pick";
import { searchVoices, voicePreview } from "@/lib/gateway/voices";
import { VOICE_TRAITS, type Voice } from "@/lib/project/types";
import { BaseConnector } from "../base";
import type { AssetResult, ConnectorGenerateParams } from "../types";

export type VoiceGenerateParams = ConnectorGenerateParams &
	Omit<Voice, "provider" | "model">;

/** Generates the voice the user picked, or else the first its traits find, heard through its preview. */
export class HttpVoiceConnector extends BaseConnector<
	VoiceGenerateParams,
	AssetResult
> {
	readonly type = "voice" as const;

	protected async _generate(params: VoiceGenerateParams): Promise<AssetResult> {
		const voiceId = params.pickedVoiceId ?? (await this.search(params));
		const { url, durationSec } = await voicePreview(this.model, voiceId);
		return { voiceId, audioUrl: url, durationSec };
	}

	private async search(params: VoiceGenerateParams): Promise<string> {
		const [found] = await searchVoices(this.model, {
			...pick(params, VOICE_TRAITS),
			limit: 1,
		});
		if (!found) throw new Error("No matching voice found");
		return found.id;
	}
}
