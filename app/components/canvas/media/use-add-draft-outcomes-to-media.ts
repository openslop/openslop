import { useEffect } from "react";
import { useSlateStatic } from "slate-react";
import { getAssets } from "@/lib/canvas/assets";
import {
	CONTENT_TYPES,
	draftedType,
	isMediaDraftType,
	type MediaDraftType,
} from "@/lib/canvas/types";
import { getPrimaryUrl } from "@/lib/connectors/asset-url";
import { errorOf } from "@/lib/generation/element-generation";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import { useProject } from "@/lib/project/use-project";

function draftedMedia(type: MediaDraftType) {
	const name = draftedType(type);
	return { name, kind: CONTENT_TYPES[name].outputKind };
}

export function useAddDraftOutcomesToMedia(): void {
	const editor = useSlateStatic();
	const queue = useGenerationQueue();
	const addMedia = useProject((state) => state.addMedia);
	useEffect(
		() =>
			queue.onCommitted(({ elementType, result }) => {
				if (!isMediaDraftType(elementType)) return;
				const { name, kind } = draftedMedia(elementType);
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
	useEffect(() => {
		const moveFailures = () => {
			for (const { id, type } of getAssets(editor.children)) {
				if (!isMediaDraftType(type)) continue;
				const error = errorOf(queue.getGeneration(id));
				if (!error) continue;
				addMedia([{ state: "failed", ...draftedMedia(type), error }]);
				queue.discard(id);
			}
		};
		moveFailures();
		return queue.subscribe(moveFailures);
	}, [editor, queue, addMedia]);
}
