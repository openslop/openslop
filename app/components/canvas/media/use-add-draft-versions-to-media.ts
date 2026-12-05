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
			queue.onCommitted((version) => {
				if (!isMediaDraftType(version.elementType)) return;
				const name = draftedType(version.elementType);
				const kind = CONTENT_TYPES[name].outputKind;
				if (version.state === "failed")
					return addMedia([
						{ state: "failed", kind, name, error: version.error },
					]);
				const { result } = version;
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
}
