import type { GeneratedType } from "@/lib/canvas/types";

/** Text color keyed to the media color of what each type generates. */
export const MEDIA_TINT: Record<GeneratedType, string> = {
	speech: "text-media-speech",
	image: "text-media-image",
	video: "text-media-video",
	sound: "text-media-sound",
	music: "text-media-music",
	asset_avatar: "text-media-image",
	asset_location: "text-media-image",
	asset_prop: "text-media-image",
	asset_voice: "text-media-speech",
	asset_media_image: "text-media-image",
	asset_media_video: "text-media-video",
	asset_media_music: "text-media-music",
};
