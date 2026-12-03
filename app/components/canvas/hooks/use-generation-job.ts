import { useQueueSelector } from "@/lib/generation/generation-queue-provider";
import type { GenerationJob } from "@/lib/generation/element-generation";

export const useGenerationJob = (id: string): GenerationJob | null =>
	useQueueSelector((q) => q.getGeneration(id).job);
