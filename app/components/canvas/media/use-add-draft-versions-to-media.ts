import { useEffect } from "react";
import {
	CONTENT_TYPES,
	draftedType,
	isMediaDraftType,
} from "@/lib/canvas/types";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import { useProject } from "@/lib/project/use-project";

export function useAddDraftVersionsToMedia(): void {
	const queue = useGenerationQueue();
	const addMedia = useProject((state) => state.addMedia);
	useEffect(
		() =>
			queue.onCommitted(({ elementType, result }) => {
				if (!isMediaDraftType(elementType)) return;
				const type = draftedType(elementType);
				const kind = CONTENT_TYPES[type].outputKind;
				const url = getPrimaryUrl(result, kind);
				if (!url) throw new Error(`The ${type} came back without its ${kind}`);
				addMedia([
					{
						kind,
						name: type,
						url,
						captions: result.textTimestamps,
						costUsd: result.costUsd,
					},
				]);
			}),
		[queue, addMedia],
	);
}
