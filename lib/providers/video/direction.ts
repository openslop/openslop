import { pictured } from "@/lib/connectors/characters";
import { seats } from "@/lib/connectors/name-refs";
import type { Character, VisualModelEntry } from "@/lib/connectors/types";
import type { VideoRequest } from "./base";

/** What a shot is conditioned on, whichever vendor runs it, and the most reference images its model takes. */
export type Direction = Pick<VisualModelEntry, "maxReferenceImages"> & {
	prompt: string;
	startFrame?: string;
	characters: Character[];
	references: string[];
	continuityFrames: string[];
};

export const directionOf = (
	request: VideoRequest,
	{ maxReferenceImages }: Pick<VisualModelEntry, "maxReferenceImages">,
): Direction => ({
	maxReferenceImages,
	prompt: request.prompt,
	startFrame: request.frameImage,
	characters: request.characterAssets ?? [],
	references: request.referenceImages ?? [],
	continuityFrames: request.continuityFrames ?? [],
});

const imageRef = (seat: number) => `@Image${seat}`;

/** The shot's pictures as one numbered list, characters first and any start frame last. */
export function castPictures({
	startFrame,
	characters,
	references,
	continuityFrames,
	maxReferenceImages,
}: Direction) {
	const slots = startFrame ? maxReferenceImages - 1 : maxReferenceImages;
	const cast = pictured(characters).slice(0, slots);
	const pictures = [
		...cast.map(({ avatarUrl }) => avatarUrl),
		...references,
		...continuityFrames,
	].slice(0, slots);
	const referenceImages = startFrame ? [...pictures, startFrame] : pictures;
	return {
		referenceImages,
		refOf: seats(cast, imageRef),
		frameCue:
			startFrame && `${imageRef(referenceImages.length)} as the first frame.`,
	};
}
