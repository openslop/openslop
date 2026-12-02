"use client";

import { useCallback } from "react";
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
