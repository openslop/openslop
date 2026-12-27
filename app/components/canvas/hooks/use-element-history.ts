"use client";

import {
	useElementHistorySelector,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import type { ElementHistoryStatus } from "@/lib/generation/history";
import {
	activeVersionIndex,
	totalCostUsd,
	type ElementVersion,
} from "@/lib/generation/versions";

export type ElementVersionHistory = {
	versions: readonly ElementVersion[];
	status: ElementHistoryStatus;
	activeIndex: number;
};

export function useElementHistory(elementId: string): ElementVersionHistory {
	const versions = useElementHistorySelector((h) => h.get(elementId));
	const status = useElementHistorySelector((h) => h.status(elementId));
	const current = useQueueSelector((q) => q.getVersion(elementId));
	return {
		versions,
		status,
		activeIndex: activeVersionIndex(versions, current),
	};
}

export function useElementHistoryCostUsd(
	elementId: string,
): number | undefined {
	return useElementHistorySelector((history) =>
		totalCostUsd(history.get(elementId)),
	);
}

export function useElementVersionCount(elementId: string): number {
	return useElementHistorySelector((history) => history.get(elementId).length);
}
