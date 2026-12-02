import isEqual from "lodash/isEqual";
import mapValues from "lodash/mapValues";
import memoizeOne from "memoize-one";
import { resultIdentity } from "../connectors/asset-url";
import type { GenerationNode } from "./graph";
import type { GenerationInputs } from "./inputs";
import type { GenerationQueue } from "./queue";
import { heldOf } from "./snapshots";

/** What a dependent records about `node`: the result held for it now, which arrives after the graph is built. */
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

function judge(node: GenerationNode, queue: GenerationQueue): boolean {
	const held = heldOf(queue.getElementSnapshot(node.id));
	if (!held) return true;
	if (held.pinned) return false;
	return (
		Object.values(node.dependsOn).some((dep) => needsGeneration(dep, queue)) ||
		!isEqual(generationInputs(node, queue), held.inputs)
	);
}

// Every card asks on every queue update; judge a node once per set of results, not once per dependent.
const verdictsFor = memoizeOne(
	(_queue: GenerationQueue, _resultVersion: number) =>
		new WeakMap<GenerationNode, boolean>(),
);

export function needsGeneration(
	node: GenerationNode,
	queue: GenerationQueue,
): boolean {
	const verdicts = verdictsFor(queue, queue.getResultVersion());
	const known = verdicts.get(node);
	if (known !== undefined) return known;
	const verdict = judge(node, queue);
	verdicts.set(node, verdict);
	return verdict;
}

export const isNodeStale = (
	node: GenerationNode,
	queue: GenerationQueue,
): boolean => queue.getResult(node.id) !== null && needsGeneration(node, queue);
