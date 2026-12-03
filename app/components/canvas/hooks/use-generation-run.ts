import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { queuedReason } from "@/lib/generation/queued-reason";
import type { GenerationState } from "../elements/generation-indicator";

export function useGenerationRun(id: string): GenerationState {
	const run = useQueueSelector((q) => q.getGeneration(id).run);
	const reason = useQueueSelector((q) => queuedReason(id, q));
	return { run, queuedReason: reason };
}
