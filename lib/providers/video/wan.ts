import { pictured, type Voiced, voiced } from "@/lib/connectors/characters";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import { cutVoice, secondsCap } from "../audio-cut";
import type { Direction } from "./direction";

const MAX_IMAGES = 10;
const MAX_AUDIOS = 5;
const AUDIO_SEC = { min: 1, total: 15 };

type WanMedia = {
	type: "first_frame" | "reference_image" | "reference_audio";
	url: string;
};

type WanCast = { prompt: string; media: WanMedia[] };

const audible = async (characters: Voiced[]): Promise<Voiced[]> => {
	const heard = characters
		.filter(({ voice }) => voice.durationSec >= AUDIO_SEC.min)
		.slice(0, MAX_AUDIOS);
	const cap = secondsCap(
		heard.map(({ voice }) => voice.durationSec),
		AUDIO_SEC.total,
	);
	return Promise.all(
		heard.map(async (character) => ({
			...character,
			voice: await cutVoice(character.voice, cap),
		})),
	);
};

const media =
	(type: WanMedia["type"]) =>
	(url: string): WanMedia => ({ type, url });

/**
 * What Wan sees and hears. It takes a first frame or references, never both,
 * and the prompt names each reference by its place among its type.
 */
export async function castWan({
	prompt,
	startFrame,
	characters,
	references,
	continuityFrames,
}: Direction): Promise<WanCast> {
	if (startFrame)
		return {
			prompt: renderPrompt(prompt),
			media: [media("first_frame")(startFrame)],
		};
	const cast = pictured(characters).slice(0, MAX_IMAGES);
	const images = [
		...cast.map(({ avatarUrl }) => avatarUrl),
		...references,
		...continuityFrames,
	].slice(0, MAX_IMAGES);
	const refOf = seats(cast, (seat) => `Image ${seat}`);
	const speakers = await audible(voiced(characters));
	const cues = speakers.map(
		({ name }, index) =>
			`${refOf(name)} speaks in the voice of Audio ${index + 1}.`,
	);
	return {
		prompt: [...cues, renderPrompt(prompt, refOf)].join(" "),
		media: [
			...images.map(media("reference_image")),
			...speakers.map(({ voice }) => media("reference_audio")(voice.url)),
		],
	};
}
