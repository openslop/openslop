import { useSlateSelector } from "slate-react";
import { shallow } from "zustand/shallow";
import { findImageAsset, kindOfType } from "@/lib/canvas/assets";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { errorOf } from "@/lib/generation/element-generation";
import {
	useGenerationQueue,
	useQueueSelector,
} from "@/lib/generation/generation-queue-provider";
import { useGenerationJob } from "./use-generation-job";
import { useQueuedReason } from "./use-queued-reason";

/** A named asset's image asset: which one it is, and whatever it last generated. */
export function useImageAsset(name = "") {
	const queue = useGenerationQueue();
	const [id = "", type] = useSlateSelector((editor) => {
		const asset = findImageAsset(editor.children, name);
		return [asset?.id, asset?.type] as const;
	}, shallow);
	return {
		type,
		kind: type && kindOfType(type),
		url: useQueueSelector((q) => getPrimaryUrl(q.getResult(id), "image")),
		error: useQueueSelector((q) => errorOf(q.getGeneration(id))),
		job: useGenerationJob(id),
		queuedReason: useQueuedReason(id),
		cancel: () => queue.cancel(id),
	};
}
