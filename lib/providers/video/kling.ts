import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import { type Pictured, pictured } from "@/lib/connectors/characters";
import { cutVoice } from "../audio-cut";
import type { Direction } from "./direction";

const MAX_ELEMENTS = 7;
const MAX_ELEMENTS_WITH_FRAME = 3;
const VOICE_SEC = { min: 5, max: 30 };

/** Keeps only a voice Kling can hear, cut to the longest it takes. */
const heard = async ({ voice, ...character }: Pictured): Promise<Pictured> =>
	voice && voice.durationSec >= VOICE_SEC.min
		? { ...character, voice: await cutVoice(voice, VOICE_SEC.max) }
		: character;

type OmniCast = {
	prompt: string;
	elements: Pictured[];
	referenceImages: string[];
};

/** Who Kling Omni sees as an element, named by `elementRef`, and what fills the reference slots left. */
export async function castOmni(
	{
		prompt,
		startFrame,
		characters,
		references,
		continuityFrames,
		maxReferenceImages,
	}: Direction,
	elementRef: (seat: number) => string,
): Promise<OmniCast> {
	const slots = startFrame ? maxReferenceImages - 1 : maxReferenceImages;
	const shown = pictured(characters);
	const seated = shown.slice(
		0,
		startFrame ? MAX_ELEMENTS_WITH_FRAME : MAX_ELEMENTS,
	);
	const overflowAvatars = shown
		.slice(seated.length)
		.map(({ avatarUrl }) => avatarUrl);
	return {
		prompt: renderPrompt(prompt, seats(seated, elementRef)),
		elements: await Promise.all(seated.map(heard)),
		referenceImages: [
			...continuityFrames,
			...overflowAvatars,
			...references,
		].slice(0, slots - seated.length),
	};
}
