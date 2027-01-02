import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { hasPrompt } from "@/lib/generation/graph";
import { errorOf } from "@/lib/generation/element-generation";
import { staleReason as staleReasonOf } from "@/lib/generation/stale-reason";
import { buildNode } from "@/lib/generation/generation-graph";
import { useBuildContext } from "@/lib/generation/use-build-context";
import { useLiveNode } from "@/lib/generation/use-live-nodes";
import type { AssetResult } from "@/lib/connectors/types";
import type { GeneratableElement } from "@/lib/canvas/types";
import type { GenerationJob } from "@/lib/generation/element-generation";
import type { ElementNode } from "@/lib/generation/graph";
import { useGenerationJob } from "./use-generation-job";
import { useQueuedReason } from "./use-queued-reason";

export type GenerateControls = {
	element: GeneratableElement;
	node: ElementNode;
	job: GenerationJob | null;
	queuedReason: string | null;
	result: AssetResult | null;
	error: string | null;
	staleReason: string | null;
	hasPrompt: boolean;
	generate: () => void;
	cancel: () => void;
};

export function useGenerate(element: GeneratableElement): GenerateControls {
	const queue = useGenerationQueue();
	const buildContext = useBuildContext();
	const node = useLiveNode(element);
	const result = useQueueSelector((q) => q.getResult(node.id));
	const error = useQueueSelector((q) => errorOf(q.getGeneration(node.id)));
	const job = useGenerationJob(node.id);
	const queuedReason = useQueuedReason(node.id);
	const staleReason = useQueueSelector((q) => staleReasonOf(node, q));

	// Built again at the click: a live node keeps its old request when only the request changed.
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
		staleReason,
		hasPrompt: hasPrompt(node),
		generate,
		cancel: () => queue.cancel(node.id),
	};
}
