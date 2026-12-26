import { useSloppy } from "@/app/components/sloppy/sloppy-provider";
import { WAIT_FOR_SLOPPY } from "@/app/components/sloppy/turn-display";
import { useQueueSelector } from "@/lib/generation/generation-queue-provider";

/** Why the project can't swap to another canvas version yet: Sloppy or a generation is still writing to this one. */
export function useCanvasVersionBlocker(): string | null {
	const generating = useQueueSelector((q) => q.isBusy());
	const { loading } = useSloppy();
	if (loading) return WAIT_FOR_SLOPPY;
	if (generating) return "Wait for generation to finish";
	return null;
}
