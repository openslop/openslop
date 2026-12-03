import { useSlateStatic } from "slate-react";
import { enqueueCaptions } from "@/lib/captions/auto-captions";
import { captionsNodeId } from "@/lib/captions/captions-job";
import {
	captionsEdited,
	replaceCaptions,
	resetCaptions,
} from "@/lib/captions/caption-edits";
import type { ElementRef, GeneratedElement } from "@/lib/canvas/types";
import { resolveModel } from "@/lib/connectors/models";
import type { AssetResult } from "@/lib/connectors/types";
import { useProjectId } from "@/lib/project/project-provider";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { errorOf } from "@/lib/generation/element-generation";

/** Generates speech to text on each element's result, with the project's Captions pick at the time. */
export function useGenerateSTT() {
	const queue = useGenerationQueue();
	const editor = useSlateStatic();
	const projectId = useProjectId();
	return (elements: ElementRef[]) =>
		enqueueCaptions(
			queue,
			elements,
			resolveModel("stt", editor.defaultModels().stt),
			projectId,
		);
}

export function useElementCaptions(
	element: GeneratedElement,
	result: AssetResult | null,
) {
	const queue = useGenerationQueue();
	const generateSTT = useGenerateSTT();
	const generation = useQueueSelector((q) =>
		q.getGeneration(captionsNodeId(element.id)),
	);
	return {
		captioned: result?.textTimestamps !== undefined,
		edited: result ? captionsEdited(result) : false,
		status: generation.status.state,
		error: errorOf(generation),
		generate: () => generateSTT([element]),
		remove: () => queue.reviseResult(element, replaceCaptions),
		reset: () => queue.reviseResult(element, resetCaptions),
	};
}
