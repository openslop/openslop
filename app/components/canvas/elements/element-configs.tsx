import type { ComponentType } from "react";
import {
	Voice,
	Music,
	Image as ImageIcon,
	Video,
	Waveform,
	type IconComponent,
} from "@/components/ui/icon";
import {
	CONTENT_TYPES,
	type ContentElement,
	type ContentType,
	type ContentSpec,
} from "@/lib/canvas/types";
import { AnimateButton } from "./animate-button";
import { CharacterSwitcher } from "./character-switcher";
import { ElementCaptionsButton } from "./element-captions-button";
import { ElementVoiceButton } from "./element-voice-button";
import { MEDIA_TINT } from "./media-tint";
import { fromKeys, keysOf } from "@/lib/utils";

type ElementControl = ComponentType<{ element: ContentElement }>;

/** How a content type looks on the canvas, and the controls its card adds to every card's own. */
type ElementPresentation = {
	label: string;
	Icon: IconComponent;
	iconBgClass: string;
	placeholder: string;
	/** First in the header. */
	lead?: ElementControl;
	/** Beside the history button. */
	tools?: ElementControl[];
	/** Beside the generate button. */
	actions?: ElementControl[];
};

type ElementConfig = ContentSpec &
	ElementPresentation & { type: ContentType; colorClass: string };

const PRESENTATION: Record<ContentType, ElementPresentation> = {
	speech: {
		label: "Speech",
		Icon: Voice,
		iconBgClass: "bg-media-speech/15",
		placeholder: "What is said...",
		lead: CharacterSwitcher,
		tools: [ElementVoiceButton, ElementCaptionsButton],
	},
	image: {
		label: "Image",
		Icon: ImageIcon,
		iconBgClass: "bg-media-image/15",
		placeholder: "Describe the image...",
		actions: [AnimateButton],
	},
	video: {
		label: "Video",
		Icon: Video,
		iconBgClass: "bg-media-video/15",
		placeholder: "Describe the video...",
		tools: [ElementCaptionsButton],
	},
	sound: {
		label: "Sound",
		Icon: Waveform,
		iconBgClass: "bg-media-sound/15",
		placeholder: "Describe the sound effect...",
	},
	music: {
		label: "Music",
		Icon: Music,
		iconBgClass: "bg-media-music/15",
		placeholder: "Describe the music...",
		tools: [ElementCaptionsButton],
	},
};

export const ELEMENT_CONFIGS: Record<ContentType, ElementConfig> = fromKeys(
	keysOf(CONTENT_TYPES),
	(type) => ({
		type,
		...CONTENT_TYPES[type],
		...PRESENTATION[type],
		colorClass: MEDIA_TINT[type],
	}),
);

export const ELEMENT_LIST = Object.values(ELEMENT_CONFIGS);
