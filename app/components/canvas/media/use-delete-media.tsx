"use client";

import { useState } from "react";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { useProject } from "@/lib/project/use-project";

/** Asks before taking a piece of media out of the project. */
export function useDeleteMedia(name: string) {
	const removeMedia = useProject((state) => state.removeMedia);
	const [confirming, setConfirming] = useState(false);
	return {
		request: () => setConfirming(true),
		dialog: (
			<ConfirmDeleteDialog
				target={confirming ? name : undefined}
				onClose={() => setConfirming(false)}
				title={(target) => `Delete ${target}?`}
				description="This deletes it from the project's media. It can't be undone. Elements already using it keep it."
				actionLabel="Delete"
				onConfirm={removeMedia}
			/>
		),
	};
}
