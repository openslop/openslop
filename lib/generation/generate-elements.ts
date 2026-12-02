import type { GeneratedElement } from "@/lib/canvas/types";
import { buildNodes } from "./generation-graph";
import { hasPrompt, type BuildContext } from "./graph";
import type { GenerationQueue } from "./queue";
import { isGenerationActive } from "./snapshots";
import { needsGeneration } from "./staleness";

export type GenerateReport = { queued: number; skipped: number };

/**
 * Queues each element that has no result or an out-of-date one. The rest are
 * skipped: generated and current, already queued or running, or with nothing to
 * generate from. Safe to call again for the same elements.
 */
export function generateElements(
	queue: GenerationQueue,
	elements: GeneratedElement[],
	context: BuildContext,
): GenerateReport {
	const due = buildNodes(elements, context).filter(
		(node) =>
			hasPrompt(node) &&
			!isGenerationActive(queue.getElementSnapshot(node.id).status) &&
			needsGeneration(node, queue),
	);
	queue.enqueueGraph(due);
	return { queued: due.length, skipped: elements.length - due.length };
}
