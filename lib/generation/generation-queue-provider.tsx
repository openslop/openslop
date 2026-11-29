"use client";

import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { holdReloadFor } from "@/lib/components/reload-when-ready";
import { createStoreContext } from "@/lib/store/create-store-context";
import { ElementHistory, type ElementVersionStorage } from "./history";
import { GenerationQueue } from "./queue";
import type { ElementSnapshot } from "./snapshots";

const [GenerationQueueContext, useGenerationQueue, useQueueSelector] =
	createStoreContext<GenerationQueue>("GenerationQueueContext");
const [
	ElementHistoryContext,
	useElementHistoryStore,
	useElementHistorySelector,
] = createStoreContext<ElementHistory>("ElementHistoryContext");
export {
	useGenerationQueue,
	useQueueSelector,
	useElementHistoryStore,
	useElementHistorySelector,
};

export function GenerationQueueProvider({
	initialState,
	storage,
	children,
}: {
	initialState: Record<string, ElementSnapshot>;
	storage: ElementVersionStorage;
	children: ReactNode;
}) {
	const [{ queue, history }] = useState(() => {
		const history = new ElementHistory(storage);
		const queue = new GenerationQueue({ initialState });
		queue.onCommitted(history.record);
		return { queue, history };
	});
	useEffect(() => () => queue.cancelAll(), [queue]);
	useEffect(
		() =>
			holdReloadFor(async () => {
				if (!queue.isBusy()) return true;
				toast("Reload once generating finishes", { id: "reload-held" });
				return false;
			}),
		[queue],
	);
	return (
		<GenerationQueueContext value={queue}>
			<ElementHistoryContext value={history}>{children}</ElementHistoryContext>
		</GenerationQueueContext>
	);
}
