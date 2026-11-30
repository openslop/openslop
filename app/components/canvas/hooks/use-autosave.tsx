import { useEffect, useState } from "react";
import { toast } from "sonner";
import { toastError } from "@/lib/toast-error";
import { onPageHidden } from "@/lib/components/on-page-hidden";
import { warnBeforeUnload } from "@/lib/components/warn-before-unload";
import { createAutosaver, type Autosaver } from "@/lib/project/autosave";
import type { ProjectDocument } from "@/lib/project/project-document";
const AUTOSAVE_TOAST = { id: "autosave", position: "bottom-right" as const };

function SavedToast() {
	return (
		<div className="rounded-md border border-border bg-muted px-2.5 py-1.5 text-label text-muted-foreground">
			Saved
		</div>
	);
}

export function useAutosave(
	projectId: string,
	document: ProjectDocument,
): Autosaver {
	const [autosaver] = useState(() =>
		createAutosaver({
			projectId,
			document,
			onSaved: () =>
				toast.custom(() => <SavedToast />, {
					...AUTOSAVE_TOAST,
					duration: 1500,
				}),
			onError: (error) => toastError(error, "Save failed", AUTOSAVE_TOAST),
		}),
	);

	useEffect(() => () => autosaver.flush(), [autosaver]);

	useEffect(() => onPageHidden(autosaver.flush), [autosaver]);

	useEffect(() => warnBeforeUnload(() => !autosaver.isSaved()), [autosaver]);

	return autosaver;
}
