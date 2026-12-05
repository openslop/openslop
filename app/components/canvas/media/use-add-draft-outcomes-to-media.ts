import { useEffect } from "react";
import {
	CONTENT_TYPES,
	draftedType,
	isMediaDraftType,
} from "@/lib/canvas/types";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import { useProject } from "@/lib/project/use-project";

export function useAddDraftOutcomesToMedia(): void {
	const queue = useGenerationQueue();
	const addMedia = useProject((state) => state.addMedia);
	const addFailedMedia = useProject((state) => state.addFailedMedia);
	useEffect(
		() =>
			queue.onCommitted(({ elementType, result }) => {
				if (!isMediaDraftType(elementType)) return;
				const name = draftedType(elementType);
				const kind = CONTENT_TYPES[name].outputKind;
				const url = getPrimaryUrl(result, kind);
				if (!url) throw new Error(`The ${name} came back without its ${kind}`);
				addMedia([
					{
						kind,
						name,
						url,
						captions: result.textTimestamps,
						costUsd: result.costUsd,
					},
				]);
			}),
		[queue, addMedia],
	);
	useEffect(
		() =>
			queue.onFailed(({ elementType, error }) => {
				if (!isMediaDraftType(elementType)) return;
				const name = draftedType(elementType);
				addFailedMedia({ kind: CONTENT_TYPES[name].outputKind, name, error });
			}),
		[queue, addFailedMedia],
	);
}
