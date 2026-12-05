import type { GeneratedElement } from "@/lib/canvas/types";
import { buildNodes } from "./generation-graph";
import { hasPrompt, type BuildContext } from "./graph";
import type { GenerationQueue } from "./queue";
import { needsGeneration } from "./staleness";

export type GenerateReport = { queued: number; skipped: number };

/** Queues each element that is due and not already queued, so calling it twice queues once. */
export function generateElements(
	queue: GenerationQueue,
	elements: GeneratedElement[],
	context: BuildContext,
): GenerateReport {
	const due = buildNodes(elements, context).filter(
		(node) =>
			hasPrompt(node) &&
			queue.getJob(node.id) === null &&
			needsGeneration(node, queue),
	);
	queue.enqueueGraph(due);
	return { queued: due.length, skipped: elements.length - due.length };
}
