import isEqual from "lodash/isEqual";
import mapValues from "lodash/mapValues";
import memoizeOne from "memoize-one";
import { resultIdentity } from "../connectors/asset-url";
import type { GenerationNode, NodeId } from "./graph";
import type { GenerationInputs } from "./inputs";
import type { GenerationQueue } from "./queue";

/** What a dependent records about `node`: its current result, which arrives after the graph is built. */
const identityOf = (node: GenerationNode, queue: GenerationQueue): string => {
	const result = queue.getResult(node.id);
	return result ? resultIdentity(result) : "";
};

export function generationInputs(
	node: GenerationNode,
	queue: GenerationQueue,
): GenerationInputs {
	return {
		...node.inputs,
		dependencies: mapValues(node.dependsOn, (dep) => identityOf(dep, queue)),
	};
}

type NeedsGeneration = (node: GenerationNode) => boolean;

function judge(
	node: GenerationNode,
	queue: GenerationQueue,
	needs: NeedsGeneration,
): boolean {
	const version = queue.getVersion(node.id);
	if (!version) return true;
	if (version.pinned) return false;
	return (
		Object.values(node.dependsOn).some(needs) ||
		!isEqual(generationInputs(node, queue), version.inputs)
	);
}

// Every card asks on every queue update; judge a node once per set of results, not once per dependent.
const verdictsFor = memoizeOne(
	(_queue: GenerationQueue, _resultRevision: number) =>
		new WeakMap<GenerationNode, boolean>(),
);

export function needsGeneration(
	node: GenerationNode,
	queue: GenerationQueue,
): boolean {
	const verdicts = verdictsFor(queue, queue.getResultRevision());
	const known = verdicts.get(node);
	if (known !== undefined) return known;
	const verdict = judge(node, queue, (dep) => needsGeneration(dep, queue));
	verdicts.set(node, verdict);
	return verdict;
}

/** {@link needsGeneration} as it will be once the `kept` results are pinned. */
export function needsGenerationKeeping(
	queue: GenerationQueue,
	kept: ReadonlySet<NodeId>,
): NeedsGeneration {
	const verdicts = new Map<NodeId, boolean>();
	const needs: NeedsGeneration = (node) => {
		const known = verdicts.get(node.id);
		if (known !== undefined) return known;
		const verdict = !kept.has(node.id) && judge(node, queue, needs);
		verdicts.set(node.id, verdict);
		return verdict;
	};
	return needs;
}

export const isNodeStale = (
	node: GenerationNode,
	queue: GenerationQueue,
): boolean => queue.getResult(node.id) !== null && needsGeneration(node, queue);
