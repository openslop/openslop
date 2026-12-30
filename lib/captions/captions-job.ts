import type { Caption } from "@remotion/captions";
import { isKindCaptionable, type ElementRef } from "@/lib/canvas/types";
import type { AssetResult, ModelRef } from "@/lib/connectors/types";
import type { LandingNode, NodeId } from "@/lib/generation/graph";
import type { GenerationQueue } from "@/lib/generation/queue";
import { AUTO_LANGUAGE, type LanguageChoice } from "@/lib/project/language";
import type { MediaItem } from "@/lib/project/media";
import type { ProjectStore } from "@/lib/project/store";
import { replaceCaptions } from "./caption-edits";

/** One captions job at a time per element, by its id, or library file, by its URL. */
export const captionsNodeId = (captioned: string): NodeId =>
	`captions:${captioned}`;

/** What every captions job is asked with: the project's Captions model and its spoken language. */
export type CaptionsRequest = {
	model: ModelRef;
	projectId: string;
	language: LanguageChoice;
};

const soundOf = (result: AssetResult) => result.videoUrl ?? result.audioUrl;

const captionsNode = (
	captioned: string,
	mediaUrl: string,
	{ model, projectId, language }: CaptionsRequest,
	landWords: (words: Caption[]) => void,
): LandingNode => ({
	id: captionsNodeId(captioned),
	inputs: {
		prompt: "",
		attributes:
			language === AUTO_LANGUAGE ? { mediaUrl } : { mediaUrl, language },
		reads: {},
	},
	dependsOn: {},
	request: { connectorType: "captions", model, config: {}, projectId },
	lands: ({ textTimestamps }) => {
		if (!textTimestamps) throw new Error("These captions have no words");
		landWords(textTimestamps);
	},
});

/** Captions the result `element` holds now, never regenerating it. */
export function elementCaptionsNode(
	queue: GenerationQueue,
	element: ElementRef,
	request: CaptionsRequest,
): LandingNode {
	const result = queue.getResult(element.id);
	if (!result)
		throw new Error(`Element "${element.id}" has nothing to caption`);
	const mediaUrl = soundOf(result);
	if (!mediaUrl) throw new Error("This clip has no sound to caption");
	return captionsNode(element.id, mediaUrl, request, (words) =>
		queue.reviseResult(element, (current) => {
			if (soundOf(current) !== mediaUrl)
				throw new Error("The clip changed while it was captioned");
			return replaceCaptions(current, words);
		}),
	);
}

export function mediaCaptionsNode(
	store: ProjectStore,
	{ name, kind, url }: MediaItem,
	request: CaptionsRequest,
): LandingNode {
	if (!isKindCaptionable(kind))
		throw new Error(`${name} has no audio to caption.`);
	return captionsNode(url, url, request, (words) =>
		store.getState().setMediaCaptions(url, words),
	);
}
