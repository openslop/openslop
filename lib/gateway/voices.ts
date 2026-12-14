import { apiJson } from "@/lib/clients/http";
import {
	VoicePreviewResponseSchema,
	VoiceSearchResponseSchema,
	type HostedVoicePreview,
	type ModelRef,
	type VoiceInfo,
	type VoiceSearchParams,
} from "@/lib/connectors/types";
import { apiPrefixFor } from "./prefix";

/** A voice search names its model like a generation does, so the route knows whose key to read. */
export async function searchVoices(
	{ provider, model }: ModelRef,
	params: VoiceSearchParams,
): Promise<VoiceInfo[]> {
	const { voices } = await apiJson(
		`${apiPrefixFor(provider)}/tts/voices`,
		VoiceSearchResponseSchema,
		{ params: { ...params, provider, model } },
	);
	return voices;
}

export async function voicePreview(
	{ provider, model }: ModelRef,
	voiceId: string,
): Promise<HostedVoicePreview> {
	const { preview } = await apiJson(
		`${apiPrefixFor(provider)}/tts/voices/preview`,
		VoicePreviewResponseSchema,
		{ params: { voiceId, provider, model } },
	);
	return preview;
}
