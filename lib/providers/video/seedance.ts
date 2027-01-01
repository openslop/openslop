import compact from "lodash/compact";
import { renderPrompt } from "@/lib/connectors/name-refs";
import { type Voiced, voiced } from "@/lib/connectors/characters";
import { castPictures, type Direction } from "./direction";
import { audibleSpeakers } from "./speakers";

const MIN_AUDIO_SEC = 2;
const TOTAL_AUDIO_SEC = 30;

export type SeedanceLimits = { maxReferences: number; maxAudios: number };

export const SEEDANCE_2_6: SeedanceLimits = {
	maxReferences: 30,
	maxAudios: 10,
};

export const SEEDANCE_2_6_FLASH: SeedanceLimits = {
	maxReferences: 10,
	maxAudios: 5,
};

const voiceCue =
	(refOf: (name: string) => string) =>
	({ name }: Voiced, index: number) =>
		`@Audio${index + 1} defines ${refOf(name)}'s vocal timbre, pitch, and speech cadence.`;

type SeedanceCast = {
	prompt: string;
	referenceImages: string[];
	referenceAudios: string[];
};

/** What Seedance sees and hears, each named in the prompt. */
export async function castSeedance(
	direction: Direction,
	{ maxReferences, maxAudios }: SeedanceLimits,
): Promise<SeedanceCast> {
	const { referenceImages, refOf, frameCue } = castPictures(
		direction,
		maxReferences,
	);
	const heard = await audibleSpeakers(voiced(direction.characters), {
		maxAudios,
		minAudioSec: MIN_AUDIO_SEC,
		totalAudioSec: TOTAL_AUDIO_SEC,
	});
	return {
		prompt: compact([
			frameCue,
			...heard.map(voiceCue(refOf)),
			renderPrompt(direction.prompt, refOf),
		]).join(" "),
		referenceImages,
		referenceAudios: heard.map(({ voice }) => voice.url),
	};
}
