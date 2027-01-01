import { CONTENT_TYPES } from "@/lib/canvas/types";
import type { ResolvedElement } from "./types";

const BLACK_PIXEL =
	"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR42mNgYGAAAAAEAAHI6uv5AAAAAElFTkSuQmCC";

/** Plays as a black still, held for as long as the speech over it. */
export const PLACEHOLDER_MEDIA = {
	url: BLACK_PIXEL,
	trimDurationSec: 0,
	mediaDurationSec: 0,
	trimStartSec: 0,
	loops: 1,
	loop: false,
	volume: 0,
	motion: "none",
} as const satisfies Partial<ResolvedElement>;

export const isPlaceholder = ({ url }: Pick<ResolvedElement, "url">) =>
	url === BLACK_PIXEL;

/** A placeholder keeps its visual's own type but plays as a still. */
export const isStill = (element: ResolvedElement) =>
	isPlaceholder(element) || CONTENT_TYPES[element.type].outputKind === "image";

/** The placeholder under speech that opens the video before any visual. */
export const openingPlaceholder = ({
	sceneId,
	sceneNumber,
}: ResolvedElement): ResolvedElement => ({
	...PLACEHOLDER_MEDIA,
	id: "blank",
	type: "image",
	role: "foreground",
	layer: "visual",
	sceneId,
	sceneNumber,
	prompt: "",
});
