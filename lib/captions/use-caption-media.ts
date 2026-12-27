"use client";

import { useCallback } from "react";
import { useSlateStatic } from "slate-react";
import { resolveModel } from "@/lib/connectors/models";
import { errorOf } from "@/lib/generation/element-generation";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import { requireMedia, type MediaItem } from "@/lib/project/media";
import { useProjectId } from "@/lib/project/project-provider";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { mediaCaptionsNode } from "./captions-job";

/** Captions a library file, joining the job already captioning it. Returns the words it then holds: none if its first captioning was cancelled. */
export function useCaptionMedia() {
	const editor = useSlateStatic();
	const queue = useGenerationQueue();
	const store = useProjectStoreHandle();
	const projectId = useProjectId();
	return useCallback(
		async (item: MediaItem) => {
			const node = mediaCaptionsNode(
				store,
				item,
				resolveModel("captions", editor.defaultModels().captions),
				projectId,
			);
			queue.enqueueGraph([node]);
			await queue.settled([node.id]);
			const error = errorOf(queue.getGeneration(node.id));
			if (error) throw new Error(error);
			return requireMedia(store.getState().media, item.url).captions;
		},
		[editor, queue, store, projectId],
	);
}
