import { errorOf } from "@/lib/generation/element-generation";
import type {
	ElementNode,
	GenerationNode,
	NodeId,
} from "@/lib/generation/graph";
import type { GenerationQueue } from "@/lib/generation/queue";
import { generationInputs } from "@/lib/generation/staleness";

const isJobOf = (draftId: NodeId) => (id: NodeId) =>
	id === draftId || id.startsWith(`${draftId}:`);

export const runningJobIds = (queue: GenerationQueue, draftId: NodeId) =>
	queue.getJobIds().filter(isJobOf(draftId));

export const failedJobIds = (queue: GenerationQueue, draftId: NodeId) =>
	queue
		.getIds()
		.filter(isJobOf(draftId))
		.filter((id) => errorOf(queue.getGeneration(id)) !== null);

/** The draft's own id, or a numbered one while that is busy. */
function freeJobId(queue: GenerationQueue, draftId: NodeId): NodeId {
	let id = draftId;
	for (let n = 2; queue.getJob(id) !== null; n++) id = `${draftId}:${n}`;
	return id;
}

function draftJobNode(
	queue: GenerationQueue,
	draft: ElementNode,
): GenerationNode {
	const id = freeJobId(queue, draft.id);
	if (id === draft.id) return draft;
	return {
		id,
		inputs: draft.inputs,
		dependsOn: draft.dependsOn,
		request: draft.request,
		lands: (result) =>
			queue.recordVersion({
				elementId: draft.id,
				elementType: draft.elementType,
				inputs: generationInputs(draft, queue),
				result,
				pinned: false,
			}),
	};
}

/** Starts one more job for a draft, whether or not it is generating already, in place of any that failed. */
export function generateDraft(queue: GenerationQueue, draft: ElementNode) {
	queue.clearErrors(failedJobIds(queue, draft.id));
	queue.enqueueGraph([draftJobNode(queue, draft)]);
}
