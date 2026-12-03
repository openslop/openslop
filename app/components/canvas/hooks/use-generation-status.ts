import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { queuedReason } from "@/lib/generation/queued-reason";
import type { GenerationState } from "../elements/generation-indicator";

export function useGenerationStatus(id: string): GenerationState {
	const status = useQueueSelector((q) => q.getGeneration(id).status);
	const reason = useQueueSelector((q) => queuedReason(id, q));
	return { status, queuedReason: reason };
}
