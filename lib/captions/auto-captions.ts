import type { Descendant } from "slate";
import { getContentElements } from "@/lib/canvas/scenes";
import {
	isCaptionable,
	type ContentElement,
	type ElementRef,
} from "@/lib/canvas/types";
import type { ModelRef } from "@/lib/connectors/types";
import type { GenerationQueue } from "@/lib/generation/queue";
import {
	versionOf,
	isGenerationActive,
	type ElementGeneration,
} from "@/lib/generation/element-generation";
import { captionsEdited } from "./caption-edits";
import { captionsNode, captionsNodeId } from "./captions-job";

type ContentRef = Pick<ContentElement, "id" | "type">;

type GetGeneration = (id: string) => ElementGeneration;

type SkippedElement = { id: string; reason: string };

export type CaptionsReport = { queued: string[]; skipped: SkippedElement[] };

export const autoCaptionElements = (nodes: Descendant[]): ContentElement[] =>
	getContentElements(nodes).filter(
		({ type }) => isCaptionable(type) && type !== "music",
	);

export const withoutCaptions = (
	elements: ContentRef[],
	getGeneration: GetGeneration,
) =>
	elements.filter(
		({ id }) =>
			versionOf(getGeneration(id))?.result.textTimestamps === undefined,
	);

export const isCaptioning = (getGeneration: GetGeneration, id: string) =>
	isGenerationActive(getGeneration(captionsNodeId(id)).status);

function skipReason(
	{ id, type }: ContentRef,
	getGeneration: GetGeneration,
): string | undefined {
	if (!isCaptionable(type)) return "never shows captions";
	const generation = getGeneration(id);
	const version = versionOf(generation);
	if (!version) return "isn't generated yet";
	if (isGenerationActive(generation.status)) return "is still generating";
	if (isCaptioning(getGeneration, id)) return "is already being captioned";
	if (captionsEdited(version.result)) return "has hand-edited captions";
}

export function planCaptions(
	elements: ContentRef[],
	getGeneration: GetGeneration,
): { ready: ContentRef[]; skipped: SkippedElement[] } {
	const ready: ContentRef[] = [];
	const skipped: SkippedElement[] = [];
	for (const element of elements) {
		const reason = skipReason(element, getGeneration);
		if (reason) skipped.push({ id: element.id, reason });
		else ready.push(element);
	}
	return { ready, skipped };
}

/** Runs speech to text on the current result of each element. */
export function enqueueCaptions(
	queue: GenerationQueue,
	elements: ElementRef[],
	model: ModelRef,
	projectId: string,
) {
	queue.enqueueGraph(
		elements.map((element) => {
			const result = queue.getResult(element.id);
			if (!result)
				throw new Error(`Element "${element.id}" has nothing to caption`);
			return captionsNode(element, result, model, projectId);
		}),
	);
}

/** Queues speech to text on every element it can run on now, and says why it skipped the rest. */
export function captionElements(
	queue: GenerationQueue,
	elements: ContentRef[],
	model: ModelRef,
	projectId: string,
): CaptionsReport {
	const { ready, skipped } = planCaptions(elements, queue.getGeneration);
	enqueueCaptions(queue, ready, model, projectId);
	return { queued: ready.map(({ id }) => id), skipped };
}
