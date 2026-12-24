import { hasPrompt, type GenerationNode } from "./graph";
import type { GenerationQueue } from "./queue";

export type GenerateReport = {
	queued: string[];
	skipped: { id: string; reason: string }[];
};

function skipReason(
	node: GenerationNode,
	queue: GenerationQueue,
): string | undefined {
	if (!hasPrompt(node)) return "has no prompt";
	if (queue.getVersion(node.id)?.pinned) return "is the user's own file";
}

/** Queues every node that can generate, and says why it skipped the rest. */
export function generateNodes(
	queue: GenerationQueue,
	nodes: GenerationNode[],
): GenerateReport {
	const ready: GenerationNode[] = [];
	const skipped: GenerateReport["skipped"] = [];
	for (const node of nodes) {
		const reason = skipReason(node, queue);
		if (reason) skipped.push({ id: node.id, reason });
		else ready.push(node);
	}
	queue.enqueueGraph(ready);
	return { queued: ready.map(({ id }) => id), skipped };
}
