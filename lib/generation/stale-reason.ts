import isEqual from "lodash/isEqual";
import lowerCase from "lodash/lowerCase";
import union from "lodash/union";
import uniq from "lodash/uniq";
import upperFirst from "lodash/upperFirst";
import type { CanvasElement } from "@/lib/canvas/types";
import { namedList } from "@/lib/format";
import type { Version } from "./element-generation";
import type { GenerationNode } from "./graph";
import { getPromptText } from "./inputs";
import type { GenerationQueue } from "./queue";
import { generationInputs, isNodeStale, needsGeneration } from "./staleness";

const changedKeys = (
	current: Record<string, unknown>,
	previous: Record<string, unknown>,
) =>
	union(Object.keys(current), Object.keys(previous)).filter(
		(key) => current[key] !== previous[key],
	);

/** Everything about `node` that no longer matches the result it produced. */
function changedInputs(node: GenerationNode, queue: GenerationQueue): string[] {
	const previous = queue.getVersion(node.id)?.inputs;
	if (!previous) return [];
	const current = generationInputs(node, queue);
	return uniq([
		...(current.prompt !== previous.prompt ? ["the prompt"] : []),
		...changedKeys(current.attributes, previous.attributes).map(lowerCase),
		...changedKeys(current.reads, previous.reads),
		...changedKeys(current.dependencies, previous.dependencies),
		...Object.entries(node.dependsOn)
			.filter(([, dep]) => needsGeneration(dep, queue))
			.map(([label]) => label),
	]);
}

/** The prompt or attributes moved off the ones that produced `version`. */
export const hasEditsSinceResult = (
	element: CanvasElement,
	{ inputs }: Version,
): boolean =>
	getPromptText(element) !== inputs.prompt ||
	!isEqual(element.generationAttributes ?? {}, inputs.attributes);

/**
 * Why the badge is lit, in the user's terms. A dependency has no visible locus
 * on the canvas, so naming it is the whole point. `null` means not stale.
 */
export function staleReason(
	node: GenerationNode,
	queue: GenerationQueue,
): string | null {
	if (!isNodeStale(node, queue)) return null;
	const changes = changedInputs(node, queue);
	const what = changes.length > 0 ? namedList(changes) : "its inputs";
	return `${upperFirst(what)} changed — regenerate to update`;
}
