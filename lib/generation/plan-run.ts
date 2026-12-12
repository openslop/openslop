import { flattenGraph, type GenerationNode, type NodeId } from "./graph";
import type { GenerationQueue } from "./queue";
import { needsGenerationKeeping } from "./staleness";

/** A stale result outside the ones asked for, which the run replaces because `dependent` uses it. */
export type PulledIn = { node: GenerationNode; dependent: GenerationNode };

export type RunPlan = {
	/** Everything the run queues, dependencies first. */
	nodes: GenerationNode[];
	pulledIn: PulledIn[];
};

/** What generating `roots` queues, once the `kept` results are pinned: the roots, and each dependency that needs generating and is used by something queued. */
export function planRun(
	roots: GenerationNode[],
	queue: GenerationQueue,
	kept: ReadonlySet<NodeId> = new Set(),
): RunPlan {
	const needs = needsGenerationKeeping(queue, kept);
	const rootIds = new Set(roots.map(({ id }) => id));
	const dependentOf = new Map<NodeId, GenerationNode>();
	const nodes: GenerationNode[] = [];
	const pulledIn: PulledIn[] = [];
	for (const node of flattenGraph(roots).toReversed()) {
		const dependent = dependentOf.get(node.id);
		const runs =
			queue.getJob(node.id) === null &&
			(rootIds.has(node.id) || (dependent !== undefined && needs(node)));
		if (!runs) continue;
		nodes.unshift(node);
		if (dependent && !rootIds.has(node.id) && queue.getResult(node.id))
			pulledIn.unshift({ node, dependent });
		for (const dep of Object.values(node.dependsOn))
			if (!dependentOf.has(dep.id)) dependentOf.set(dep.id, node);
	}
	return { nodes, pulledIn };
}
