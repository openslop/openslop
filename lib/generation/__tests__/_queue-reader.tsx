import { useGenerationQueue } from "../generation-queue-provider";
import type { GenerationQueue } from "../queue";

/** Hands the generation queue in context to `onRead` on every render. */
export function QueueReader({
	onRead,
}: {
	onRead: (queue: GenerationQueue) => void;
}) {
	onRead(useGenerationQueue());
	return null;
}
