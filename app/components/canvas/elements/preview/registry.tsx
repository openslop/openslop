import type { ReactNode } from "react";
import type { ResultKind } from "@/lib/canvas/types";
import { AudioResultPreview } from "./audio-result-preview";
import { MediaResult } from "./results";
import type { ElementPreviewProps } from "./status";

type ElementPreview = (props: ElementPreviewProps) => ReactNode;

/** How generated output of each kind renders. */
export const PREVIEWS_BY_KIND: Record<ResultKind, ElementPreview> = {
	audio: AudioResultPreview,
	image: (props) => <MediaResult {...props} outputKind="image" />,
	video: (props) => <MediaResult {...props} outputKind="video" />,
};
