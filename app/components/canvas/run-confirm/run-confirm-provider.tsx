"use client";

import { useState, type ReactNode } from "react";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import type { GenerationNode } from "@/lib/generation/graph";
import { planRun } from "@/lib/generation/plan-run";
import { type ConfirmRun, ConfirmRunContext } from "./confirm-run-context";
import { PulledInDialog } from "./pulled-in-dialog";

/** Every generate control queues through here, so none replaces results outside what it asked for without saying so. */
export function RunConfirmProvider({ children }: { children: ReactNode }) {
	const queue = useGenerationQueue();
	const [held, setHeld] = useState<GenerationNode[] | undefined>();

	const confirmRun: ConfirmRun = (roots) => {
		if (planRun(roots, queue).pulledIn.length === 0) queue.enqueueGraph(roots);
		else setHeld(roots);
	};

	return (
		<ConfirmRunContext value={confirmRun}>
			{children}
			<PulledInDialog
				roots={held}
				onClose={() => setHeld(undefined)}
				onConfirm={(roots) => {
					setHeld(undefined);
					queue.enqueueGraph(roots);
				}}
			/>
		</ConfirmRunContext>
	);
}
