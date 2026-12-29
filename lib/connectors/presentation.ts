import {
	Captions,
	Image as ImageIcon,
	Music,
	TextBox,
	Video,
	Voice,
	Waveform,
	type IconComponent,
} from "@/components/ui/icon";
import { keysOf } from "@/lib/utils";
import type { ConnectorType } from "./types";

/** How each connector type is named and drawn when a person picks its model, in the order they are listed. */
export const CONNECTOR_PRESENTATION: Record<
	ConnectorType,
	{ label: string; Icon: IconComponent }
> = {
	image: { label: "Images", Icon: ImageIcon },
	video: { label: "Videos", Icon: Video },
	speech: { label: "Speech", Icon: Voice },
	captions: { label: "Captions", Icon: Captions },
	sound: { label: "Sound", Icon: Waveform },
	music: { label: "Music", Icon: Music },
	text: { label: "Text", Icon: TextBox },
};

export const LISTED_CONNECTOR_TYPES = keysOf(CONNECTOR_PRESENTATION);
