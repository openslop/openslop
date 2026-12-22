import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import { queuedReason } from "@/lib/generation/queued-reason";

export const useQueuedReason = (id: string): string | null =>
	useQueueSelector((q) => queuedReason(id, q));
