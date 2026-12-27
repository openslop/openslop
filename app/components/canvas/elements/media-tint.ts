import {
	connectorOf,
	type ContentType,
	type GeneratableType,
} from "@/lib/canvas/types";

const MEDIA_TINT: Record<ContentType, string> = {
	speech: "text-media-speech",
	image: "text-media-image",
	video: "text-media-video",
	sound: "text-media-sound",
	music: "text-media-music",
};

/** Text color keyed to the media color of what `type` generates. */
export const mediaTint = (type: GeneratableType): string =>
	MEDIA_TINT[connectorOf(type)];
