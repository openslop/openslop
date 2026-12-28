"use client";

import { useEffect, useState, type ReactNode } from "react";
import { warnBeforeUnload } from "@/lib/components/warn-before-unload";
import { createStoreContext } from "@/lib/store/create-store-context";
import { ElementHistory, type ElementVersionStorage } from "./history";
import { GenerationQueue } from "./queue";
import type { ChangedConcurrencyLimits } from "./concurrency";
import type { SavedOutcomes } from "./element-generation";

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

const DEFAULT_LIMITS: ChangedConcurrencyLimits = {};

export function GenerationQueueProvider({
	initialState,
	storage,
	limits = DEFAULT_LIMITS,
	children,
}: {
	initialState: SavedOutcomes;
	storage: ElementVersionStorage;
	/** The account's, followed while the project is open. */
	limits?: ChangedConcurrencyLimits;
	children: ReactNode;
}) {
	const [{ queue, history }] = useState(() => {
		const history = new ElementHistory(storage);
		const queue = new GenerationQueue({ initialState, limits });
		queue.onCommitted(history.record);
		return { queue, history };
	});
	useEffect(() => queue.setLimits(limits), [queue, limits]);
	useEffect(() => () => queue.cancelAll(), [queue]);
	useEffect(() => warnBeforeUnload(queue.isBusy), [queue]);
	return (
		<GenerationQueueContext value={queue}>
			<ElementHistoryContext value={history}>{children}</ElementHistoryContext>
		</GenerationQueueContext>
	);
}
