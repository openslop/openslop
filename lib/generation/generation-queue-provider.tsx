"use client";

import { useEffect, useState, type ReactNode } from "react";
import { warnBeforeUnload } from "@/lib/components/warn-before-unload";
import { createStoreContext } from "@/lib/store/create-store-context";
import { ElementHistory, type ElementVersionStorage } from "./history";
import { GenerationQueue } from "./queue";
import type { SavedOutcomes } from "./element-generation";
import type { ElementJob } from "./recorded-job";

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

/** One array for every render, so resuming runs once per queue. */
const NO_JOBS: ElementJob[] = [];

export function GenerationQueueProvider({
	initialState,
	elementJobs = NO_JOBS,
	storage,
	children,
}: {
	initialState: SavedOutcomes;
	/** What ran on without a tab, committed or resumed once the editor mounts. */
	elementJobs?: ElementJob[];
	storage: ElementVersionStorage;
	children: ReactNode;
}) {
	const [{ queue, history }] = useState(() => {
		const history = new ElementHistory(storage);
		const queue = new GenerationQueue({ initialState });
		queue.onCommitted(history.record);
		return { queue, history };
	});
	useEffect(() => {
		queue.resume(elementJobs);
		return () => queue.cancelAll();
	}, [queue, elementJobs]);
	useEffect(() => warnBeforeUnload(queue.isBusy), [queue]);
	return (
		<GenerationQueueContext value={queue}>
			<ElementHistoryContext value={history}>{children}</ElementHistoryContext>
		</GenerationQueueContext>
	);
}
