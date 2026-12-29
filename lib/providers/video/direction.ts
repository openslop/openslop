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
