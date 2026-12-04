import type { Character } from "@/lib/connectors/types";

/** What a shot is conditioned on, whichever vendor runs it. */
export type Direction = {
	prompt: string;
	startFrame?: string;
	characters: Character[];
	references: string[];
	continuityFrames: string[];
};
