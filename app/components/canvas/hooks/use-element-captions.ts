import { enqueueCaptions } from "@/lib/captions/auto-captions";
import { captionsNodeId } from "@/lib/captions/captions-job";
import {
	captionsEdited,
	replaceCaptions,
	resetCaptions,
} from "@/lib/captions/caption-edits";
import type { ElementRef, GeneratableElement } from "@/lib/canvas/types";
import type { AssetResult } from "@/lib/connectors/types";
import { useCaptionsRequest } from "@/lib/captions/use-captions-request";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { errorOf } from "@/lib/generation/element-generation";

/** Generates captions for each element's result, with the project's Captions pick and language at the time. */
export function useGenerateCaptions() {
	const queue = useGenerationQueue();
	const captionsRequest = useCaptionsRequest();
	return (elements: ElementRef[]) =>
		enqueueCaptions(queue, elements, captionsRequest());
}

export function useElementCaptions(
	element: GeneratableElement,
	result: AssetResult | null,
) {
	const queue = useGenerationQueue();
	const generateCaptions = useGenerateCaptions();
	const generation = useQueueSelector((q) =>
		q.getGeneration(captionsNodeId(element.id)),
	);
	return {
		captioned: result?.textTimestamps !== undefined,
		edited: result ? captionsEdited(result) : false,
		job: generation.job,
		error: errorOf(generation),
		generate: () => generateCaptions([element]),
		remove: () => queue.reviseResult(element, replaceCaptions),
		reset: () => queue.reviseResult(element, resetCaptions),
	};
}
