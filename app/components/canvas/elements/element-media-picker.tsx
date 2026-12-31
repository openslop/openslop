"use client";

import { Plus } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { outputKindOf } from "@/lib/canvas/types";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import { uploadedMedia } from "@/lib/project/media";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import type { UploadKind } from "@/lib/upload/upload-files";
import { commitUploaded, isUploadable } from "@/lib/upload/uploaded-result";
import {
	ElementActionButton,
	type ElementActionLook,
} from "./element-action-button";
import { useGenerateControls } from "./generate-controls-context";
import { MediaPickerPopover, useMediaPicker } from "./media-picker";

function AddMediaPicker({
	kind,
	look,
}: {
	kind: UploadKind;
	look?: ElementActionLook;
}) {
	const queue = useGenerationQueue();
	const store = useProjectStoreHandle();
	const { node, job } = useGenerateControls();
	const picker = useMediaPicker({
		kinds: [kind],
		onPick: (url) =>
			commitUploaded(
				queue,
				node,
				uploadedMedia(store.getState().media, url, kind),
			),
	});
	const uploading = picker.upload.uploading.length > 0;
	const label = uploading ? `Uploading ${kind}…` : `Add ${kind}`;
	return (
		<MediaPickerPopover picker={picker}>
			<ElementActionButton
				icon={uploading ? <Spinner /> : <Plus />}
				label={label}
				tooltip={label}
				unavailable={job !== null || uploading}
				look={look}
			/>
		</MediaPickerPopover>
	);
}

/** Supplies the media an element would otherwise generate, on an element that takes it. */
export function AddMediaButton({ look }: { look?: ElementActionLook }) {
	const { element } = useGenerateControls();
	if (!isUploadable(element)) return null;
	return <AddMediaPicker kind={outputKindOf(element.type)} look={look} />;
}
