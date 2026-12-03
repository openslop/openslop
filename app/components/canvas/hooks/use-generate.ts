import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { hasPrompt } from "@/lib/generation/graph";
import { errorOf } from "@/lib/generation/element-generation";
import { staleReason } from "@/lib/generation/stale-reason";
import { buildNode } from "@/lib/generation/generation-graph";
import { useBuildContext } from "@/lib/generation/use-build-context";
import { useLiveNode } from "@/lib/generation/use-live-nodes";
import type { AssetResult } from "@/lib/connectors/types";
import type { GeneratedElement } from "@/lib/canvas/types";
import type { GenerationJob } from "@/lib/generation/element-generation";
import type { GenerationNode } from "@/lib/generation/graph";
import { useGenerationJob } from "./use-generation-job";
import { useQueuedReason } from "./use-queued-reason";

/** An element's generation as the UI shows it, and the actions on it. */
export type GenerateControls = {
	element: GeneratedElement;
	node: GenerationNode;
	job: GenerationJob | null;
	queuedReason: string | null;
	result: AssetResult | null;
	error: string | null;
	staleReason: string | null;
	hasPrompt: boolean;
	hasResult: boolean;
	generate: () => void;
	cancel: () => void;
};

export function useGenerate(element: GeneratedElement): GenerateControls {
	const queue = useGenerationQueue();
	const buildContext = useBuildContext();
	const node = useLiveNode(element);
	const result = useQueueSelector((q) => q.getResult(node.id));
	const error = useQueueSelector((q) => errorOf(q.getGeneration(node.id)));
	const job = useGenerationJob(node.id);
	const queuedReason = useQueuedReason(node.id);
	const reason = useQueueSelector((q) => staleReason(node, q));

	// Built again at the click: a live node's request may lag, see useLiveNode.
	const generate = () => {
		const current = buildNode(element, buildContext());
		if (!hasPrompt(current)) {
			queue.setError(current.id, "Enter a prompt first");
			return;
		}
		queue.enqueueGraph([current]);
	};

	return {
		element,
		node,
		job,
		queuedReason,
		result,
		error,
		staleReason: reason,
		hasPrompt: hasPrompt(node),
		hasResult: Boolean(result),
		generate,
		cancel: () => queue.cancel(node.id),
	};
}
