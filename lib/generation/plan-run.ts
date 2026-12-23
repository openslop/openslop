import { flattenGraph, type GenerationNode, type NodeId } from "./graph";
import type { GenerationQueue } from "./queue";
import { staleCause } from "./stale-reason";
import { needsGenerationKeeping } from "./staleness";

type Use = { label: string; dependent: GenerationNode };

/** A stale result outside the ones asked for, which the run replaces because `dependent` uses it as `label`. */
export type PulledIn = Use & { node: GenerationNode; cause: string };

export type RunPlan = {
	/** Everything the run queues, dependencies first. */
	nodes: GenerationNode[];
	pulledIn: PulledIn[];
	/** Results the run pins instead of replacing. */
	kept: ReadonlySet<NodeId>;
};

/** What generating `roots` queues when the `kept` results stay as they are. */
export function planRun(
	roots: GenerationNode[],
	queue: GenerationQueue,
	kept: ReadonlySet<NodeId> = new Set(),
): RunPlan {
	const needs = needsGenerationKeeping(queue, kept);
	const rootIds = new Set(roots.map(({ id }) => id));
	const uses = new Map<NodeId, Use>();
	const nodes: GenerationNode[] = [];
	const pulledIn: PulledIn[] = [];
	for (const node of flattenGraph(roots).toReversed()) {
		const use = uses.get(node.id);
		const runs =
			queue.getJob(node.id) === null &&
			(rootIds.has(node.id) || (use !== undefined && needs(node)));
		if (!runs) continue;
		nodes.unshift(node);
		if (use && !rootIds.has(node.id) && queue.getResult(node.id))
			pulledIn.unshift({
				node,
				cause: staleCause(node, queue, needs),
				...use,
			});
		for (const [label, dep] of Object.entries(node.dependsOn))
			if (!uses.has(dep.id)) uses.set(dep.id, { label, dependent: node });
	}
	return { nodes, pulledIn, kept };
}
