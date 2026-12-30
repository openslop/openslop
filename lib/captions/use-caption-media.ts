"use client";

import { useCallback } from "react";
import { errorOf } from "@/lib/generation/element-generation";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import { requireMedia, type MediaItem } from "@/lib/project/media";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { mediaCaptionsNode } from "./captions-job";
import { useCaptionsRequest } from "./use-captions-request";

/** Captions a library file, joining the job already captioning it. Returns the words it then holds: none if its first captioning was cancelled. */
export function useCaptionMedia() {
	const queue = useGenerationQueue();
	const store = useProjectStoreHandle();
	const captionsRequest = useCaptionsRequest();
	return useCallback(
		async (item: MediaItem) => {
			const node = mediaCaptionsNode(store, item, captionsRequest());
			queue.enqueueGraph([node]);
			await queue.settled([node.id]);
			const error = errorOf(queue.getGeneration(node.id));
			if (error) throw new Error(error);
			return requireMedia(store.getState().media, item.url).captions;
		},
		[queue, store, captionsRequest],
	);
}
