import type { Caption } from "@remotion/captions";
import { isKindCaptionable, type ElementRef } from "@/lib/canvas/types";
import type { AssetResult, ModelRef } from "@/lib/connectors/types";
import type { LandingNode, NodeId } from "@/lib/generation/graph";
import type { GenerationQueue } from "@/lib/generation/queue";
import type { MediaItem } from "@/lib/project/media";
import type { ProjectStore } from "@/lib/project/store";
import { replaceCaptions } from "./caption-edits";

/** One captions job at a time per element, by its id, or library file, by its URL. */
export const captionsNodeId = (captioned: string): NodeId =>
	`captions:${captioned}`;

const soundOf = (result: AssetResult) => result.videoUrl ?? result.audioUrl;

const captionsNode = (
	captioned: string,
	mediaUrl: string,
	model: ModelRef,
	projectId: string,
	landWords: (words: Caption[]) => void,
): LandingNode => ({
	id: captionsNodeId(captioned),
	inputs: { prompt: "", attributes: { mediaUrl }, reads: {} },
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
	model: ModelRef,
	projectId: string,
): LandingNode {
	const result = queue.getResult(element.id);
	if (!result)
		throw new Error(`Element "${element.id}" has nothing to caption`);
	const mediaUrl = soundOf(result);
	if (!mediaUrl) throw new Error("This clip has no sound to caption");
	return captionsNode(element.id, mediaUrl, model, projectId, (words) =>
		queue.reviseResult(element, (current) => {
			if (soundOf(current) !== mediaUrl)
				throw new Error("The clip changed while it was captioned");
			if (words.length === 0 && current.textTimestamps?.length)
				throw new Error("No words were heard");
			return replaceCaptions(current, words);
		}),
	);
}

export function mediaCaptionsNode(
	store: ProjectStore,
	{ name, kind, url }: MediaItem,
	model: ModelRef,
	projectId: string,
): LandingNode {
	if (!isKindCaptionable(kind))
		throw new Error(`${name} has no audio to caption.`);
	return captionsNode(url, url, model, projectId, (words) =>
		store.getState().setMediaCaptions(url, words),
	);
}
