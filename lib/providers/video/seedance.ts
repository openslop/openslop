import compact from "lodash/compact";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import { pictured, type Voiced, voiced } from "@/lib/connectors/characters";
import { cutVoice, secondsCap } from "../audio-cut";
import { type Conditioner, type Direction, inputsOf } from "./conditioning";

type SeedanceLimits = {
	maxReferences: number;
	maxAudios: number;
	minAudioSec: number;
	totalAudioSec: number;
	voicesNeedPictures: boolean;
};

export const SEEDANCE_2_5: SeedanceLimits = {
	maxReferences: 30,
	maxAudios: 10,
	minAudioSec: 2,
	totalAudioSec: 30,
	voicesNeedPictures: false,
};

const audibleSpeakers = async (
	speakers: Voiced[],
	{ maxAudios, minAudioSec, totalAudioSec }: SeedanceLimits,
): Promise<Voiced[]> => {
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

/** What Seedance sees and hears, the pictures named in the prompt by `imageRef`. */
export async function castSeedance(
	{ prompt, startFrame, characters, references, continuityFrames }: Direction,
	limits: SeedanceLimits,
	imageRef: (seat: number) => string,
): Promise<SeedanceCast> {
	const slots = startFrame ? limits.maxReferences - 1 : limits.maxReferences;
	const cast = pictured(characters).slice(0, slots);
	const pictures = [
		...cast.map(({ avatarUrl }) => avatarUrl),
		...references,
		...continuityFrames,
	].slice(0, slots);
	const referenceImages = startFrame ? [...pictures, startFrame] : pictures;
	const speakers =
		limits.voicesNeedPictures && referenceImages.length === 0
			? []
			: voiced(characters);
	const heard = await audibleSpeakers(speakers, limits);
	const refOf = seats(cast, imageRef);
	const cues = compact([
		startFrame && `${imageRef(referenceImages.length)} as the first frame.`,
		...heard.map(voiceCue(refOf)),
	]);
	return {
		prompt: [...cues, renderPrompt(prompt, refOf)].join(" "),
		referenceImages,
		referenceAudios: heard.map(({ voice }) => voice.url),
	};
}

export const seedance =
	(limits: SeedanceLimits): Conditioner =>
	async (sources) => {
		const { prompt, referenceImages, referenceAudios } = await castSeedance(
			sources,
			limits,
			(seat) => `@Image ${seat}`,
		);
		return {
			positivePrompt: prompt,
			...inputsOf({ referenceImages, referenceAudios }),
			...sources.size,
		};
	};
