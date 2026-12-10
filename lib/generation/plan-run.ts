import { flattenGraph, type GenerationNode, type NodeId } from "./graph";
import type { GenerationQueue } from "./queue";
import { isNodeStale, needsGeneration } from "./staleness";

/** A stale result outside the ones asked for, which the run replaces because `dependent` uses it. */
export type PulledIn = { node: GenerationNode; dependent: GenerationNode };

export type RunPlan = {
	/** Everything the run queues, dependencies first. */
	nodes: GenerationNode[];
	pulledIn: PulledIn[];
};

/** What generating `roots` queues: the roots, and each dependency that needs generating and is used by something queued. */
export function planRun(
	roots: GenerationNode[],
	queue: GenerationQueue,
): RunPlan {
	const rootIds = new Set(roots.map(({ id }) => id));
	const dependentOf = new Map<NodeId, GenerationNode>();
	const nodes: GenerationNode[] = [];
	const pulledIn: PulledIn[] = [];
	for (const node of flattenGraph(roots).toReversed()) {
		const dependent = dependentOf.get(node.id);
		const runs =
			queue.getJob(node.id) === null &&
			(rootIds.has(node.id) ||
				(dependent !== undefined && needsGeneration(node, queue)));
		if (!runs) continue;
		nodes.unshift(node);
		if (dependent && !rootIds.has(node.id) && isNodeStale(node, queue))
			pulledIn.unshift({ node, dependent });
		for (const dep of Object.values(node.dependsOn))
			if (!dependentOf.has(dep.id)) dependentOf.set(dep.id, node);
	}
	return { nodes, pulledIn };
}
