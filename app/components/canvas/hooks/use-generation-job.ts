import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { queuedReason } from "@/lib/generation/queued-reason";
import type { GenerationState } from "../elements/generation-indicator";

export function useGenerationJob(id: string): GenerationState {
	const job = useQueueSelector((q) => q.getGeneration(id).job);
	const reason = useQueueSelector((q) => queuedReason(id, q));
	return { job, queuedReason: reason };
}
