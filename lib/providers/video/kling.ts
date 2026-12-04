import compact from "lodash/compact";
import { nanoid } from "nanoid";
import { renderPrompt, seats } from "@/lib/connectors/name-refs";
import { type Pictured, pictured } from "@/lib/connectors/characters";
import { cutVoice } from "../audio-cut";
import { type Conditioner, type Direction, inputsOf } from "./conditioning";

const MAX_REFERENCES = 7;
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
	{ prompt, startFrame, characters, references, continuityFrames }: Direction,
	elementRef: (seat: number) => string,
): Promise<OmniCast> {
	const slots = startFrame ? MAX_REFERENCES - 1 : MAX_REFERENCES;
	const shown = pictured(characters);
	const seated = shown.slice(
		0,
		startFrame ? MAX_ELEMENTS_WITH_FRAME : MAX_REFERENCES,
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

type RunwareOmni = {
	maxDescription: number;
	soundSetting: boolean;
	resolutionWithFrame: boolean;
};

export const klingOmni =
	(limits: RunwareOmni): Conditioner =>
	async (sources) => {
		const { startFrame, size, resolution } = sources;
		const { prompt, elements, referenceImages } = await castOmni(
			sources,
			(seat) => `<<<element_${seat}>>>`,
		);
		return {
			positivePrompt: prompt,
			...inputsOf({
				frameImages: compact([
					startFrame && { image: startFrame, frame: "first" },
				]),
				elements: elements.map(({ name, avatarUrl, voice }) => ({
					// Runware keeps elements by id across requests, so each request makes its own.
					id: nanoid(20),
					description: name.slice(0, limits.maxDescription),
					frontalImage: avatarUrl,
					images: [avatarUrl],
					...(voice && { voices: [voice.url] }),
				})),
				referenceImages,
			}),
			...(limits.soundSetting && {
				providerSettings: { klingai: { sound: true } },
			}),
			...(startFrame ? limits.resolutionWithFrame && { resolution } : size),
		};
	};
