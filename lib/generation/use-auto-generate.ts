"use client";

import { useCallback, useEffect } from "react";
import { useSlateStatic } from "slate-react";
import { getContentElements } from "@/lib/canvas/scenes";
import { isGenerated } from "@/lib/canvas/types";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { generateElements } from "./generate-elements";
import { useGenerationQueue } from "./generation-queue-provider";
import { useBuildContext } from "./use-build-context";

/**
 * In YOLO mode, generates the elements `ids` names, or everything in the
 * scenes when it names none. Out of it, does nothing.
 */
export function useAutoGenerate(): (ids?: string[]) => void {
	const editor = useSlateStatic();
	const store = useProjectStoreHandle();
	const queue = useGenerationQueue();
	const buildContext = useBuildContext();
	return useCallback(
		(ids) => {
			if (!store.getState().yoloMode) return;
			const context = buildContext();
			const elements = ids
				? context.canvas
						.filter(isGenerated)
						.filter(({ id }) => ids.includes(id))
				: getContentElements(editor.children);
			generateElements(queue, elements, context);
		},
		[editor, store, queue, buildContext],
	);
}

/** In YOLO mode, generates a result again when it lands already out of date, its inputs having changed while it ran. */
export function useRequeueStaleResults(): void {
	const queue = useGenerationQueue();
	const autoGenerate = useAutoGenerate();
	useEffect(
		() =>
			queue.onCommitted(({ elementId }) =>
				// The queue still counts the committing job as running until this listener returns.
				queueMicrotask(() => autoGenerate([elementId])),
			),
		[queue, autoGenerate],
	);
}
