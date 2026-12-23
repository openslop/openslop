"use client";

import { useCallback, useEffect } from "react";
import { isContentElement } from "@/lib/canvas/guards";
import { isGenerated } from "@/lib/canvas/types";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { generateElements } from "./generate-elements";
import { useGenerationQueue } from "./generation-queue-provider";
import { useBuildContext } from "./use-build-context";

/** Does nothing outside YOLO mode; without `ids`, covers everything in the scenes. */
export function useAutoGenerate(): (ids?: string[]) => void {
	const store = useProjectStoreHandle();
	const queue = useGenerationQueue();
	const buildContext = useBuildContext();
	return useCallback(
		(ids) => {
			if (!store.getState().yoloMode) return;
			const context = buildContext();
			const elements = context.canvas
				.filter(isGenerated)
				.filter((element) =>
					ids ? ids.includes(element.id) : isContentElement(element),
				);
			generateElements(queue, elements, context);
		},
		[store, queue, buildContext],
	);
}

/** In YOLO mode, generates a result again when it lands already out of date, its inputs having changed while it ran. */
export function useRequeueStaleResults(): void {
	const queue = useGenerationQueue();
	const autoGenerate = useAutoGenerate();
	useEffect(
		() => queue.onGenerated((id) => autoGenerate([id])),
		[queue, autoGenerate],
	);
}
