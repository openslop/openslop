import { flattenGraph, type GenerationNode } from "./graph";
import type { GenerationQueue } from "./queue";
import { isNodeStale, needsGeneration } from "./staleness";

/** A stale result outside the ones asked for, which the run replaces because `dependent` uses it. */
export type PulledIn = { node: GenerationNode; dependent: GenerationNode };

export type RunPlan = {
	/** Everything the run queues, dependencies first. */
	nodes: GenerationNode[];
	pulledIn: PulledIn[];
};

/** What generating `roots` would queue. Roots always run: asking to generate something means regenerating it. */
export function planRun(
	roots: GenerationNode[],
	queue: GenerationQueue,
): RunPlan {
	const rootIds = new Set(roots.map(({ id }) => id));
	const nodes = flattenGraph(roots).filter(
		(node) =>
			queue.getJob(node.id) === null &&
			(rootIds.has(node.id) || needsGeneration(node, queue)),
	);
	const pulledIn = nodes.flatMap((node) => {
		if (rootIds.has(node.id) || !isNodeStale(node, queue)) return [];
		const dependent = nodes.find((candidate) =>
			Object.values(candidate.dependsOn).some(({ id }) => id === node.id),
		);
		return dependent ? [{ node, dependent }] : [];
	});
	return { nodes, pulledIn };
}
