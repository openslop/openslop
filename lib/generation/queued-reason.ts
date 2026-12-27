import uniq from "lodash/uniq";
import { namedList } from "@/lib/format";
import { CONNECTOR_PRESENTATION } from "../connectors/presentation";
import type { GenerationNode } from "./graph";
import type { GenerationQueue } from "./queue";

/** The blockers at the bottom of `node`'s chain, past any still queued behind their own. */
function waitingFor(node: GenerationNode, queue: GenerationQueue): string[] {
	return uniq(
		queue.blockingDependencies(node).flatMap(([label, dep]) => {
			const deeper = waitingFor(dep, queue);
			return deeper.length > 0 ? deeper : [label];
		}),
	);
}

/** Why a queued element hasn't started, naming dependencies that often have no card on the canvas. */
export function queuedReason(
	id: string,
	queue: GenerationQueue,
): string | null {
	const node = queue.queuedNode(id);
	if (!node) return null;
	const blockers = waitingFor(node, queue);
	if (blockers.length > 0) return `Waiting for ${namedList(blockers)}`;
	const { connectorType } = node.request;
	if (queue.hasCapacity(connectorType)) return null;
	const media = CONNECTOR_PRESENTATION[connectorType].label.toLowerCase();
	return `On hold, waiting for other ${media} to finish`;
}
