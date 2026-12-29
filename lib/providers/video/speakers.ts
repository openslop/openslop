import type { Voiced } from "@/lib/connectors/characters";
import { cutVoice, secondsCap } from "../audio-cut";

export type AudioLimits = {
	maxAudios: number;
	minAudioSec: number;
	totalAudioSec: number;
};

/** The speakers a model can hear, their voices cut to fit its limits. */
export async function audibleSpeakers(
	speakers: Voiced[],
	{ maxAudios, minAudioSec, totalAudioSec }: AudioLimits,
): Promise<Voiced[]> {
	const heard = speakers
		.filter(({ voice }) => voice.durationSec >= minAudioSec)
		.slice(0, maxAudios);
	const cap = secondsCap(
		heard.map(({ voice }) => voice.durationSec),
		totalAudioSec,
	);
	return Promise.all(
		heard.map(async (speaker) => ({
			...speaker,
			voice: await cutVoice(speaker.voice, cap),
		})),
	);
}
