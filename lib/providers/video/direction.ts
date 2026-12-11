import type { Character } from "@/lib/connectors/types";
import type { VideoRequest } from "./base";

/** What a shot is conditioned on, whichever vendor runs it. */
export type Direction = {
	prompt: string;
	startFrame?: string;
	characters: Character[];
	references: string[];
	continuityFrames: string[];
};

export const directionOf = (request: VideoRequest): Direction => ({
	prompt: request.prompt,
	startFrame: request.frameImage,
	characters: request.characterAssets ?? [],
	references: request.referenceImages ?? [],
	continuityFrames: request.continuityFrames ?? [],
});
