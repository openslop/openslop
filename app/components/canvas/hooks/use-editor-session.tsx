import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { createEditor } from "slate";
import { withHistory } from "slate-history";
import { toast } from "sonner";
import { onPageHidden } from "@/lib/components/on-page-hidden";
import { warnBeforeUnload } from "@/lib/components/warn-before-unload";
import { resolveDefaultModels } from "@/lib/connectors/models";
import { useGenerationQueue } from "@/lib/generation/generation-queue-provider";
import { applyScriptToEditor } from "@/lib/project/apply-script";
import { createAutosaver } from "@/lib/project/autosave";
import { CanvasHistory } from "@/lib/project/canvas-history";
import { canvasVersionStorage } from "@/lib/project/canvas-version-storage";
import { createProjectDocument } from "@/lib/project/project-document";
import { useInitialScript, useProjectId } from "@/lib/project/project-provider";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { toastError } from "@/lib/toast-error";
import { useAccountStoreHandle } from "@/lib/user/account-store-provider";
import { withCanvas } from "@/lib/canvas/editor/with-canvas";
import { withMediaDrafts } from "@/lib/canvas/editor/with-media-drafts";

const SAVED_TOAST = {
	id: "saved",
	position: "bottom-right",
	duration: 1500,
} as const;
const SAVE_FAILED_TOAST = {
	id: "save-failed",
	position: "bottom-right",
} as const;

// Sonner holds a dismiss until the tab is visible, where it would clear a failure that came after it.
const isSaveFailedShowing = () =>
	toast.getToasts().some(({ id }) => id === SAVE_FAILED_TOAST.id);

function SavedToast() {
	return (
		<div className="rounded-md border border-border bg-muted px-2.5 py-1.5 text-label text-muted-foreground">
			Saved
		</div>
	);
}

/** Every wire between the Slate editor and the project: the script it opens on, autosave and version history. */
export function useEditorSession() {
	const projectId = useProjectId();
	const script = useInitialScript();
	const store = useProjectStoreHandle();
	const account = useAccountStoreHandle();
	const queue = useGenerationQueue();
	const router = useRouter();
	// Scene ids render as data-scene-id, so the server render and hydration must mint the same ones.
	const idPrefix = useId();

	const [{ editor, autosaver, history }] = useState(() => {
		const editor = withMediaDrafts(withCanvas(withHistory(createEditor())));
		editor.defaultModels = () =>
			resolveDefaultModels({
				project: store.getState().models,
				account: account.getState().models,
			});
		applyScriptToEditor(editor, script, (index) => `${idPrefix}${index}`);

		const document = createProjectDocument({ editor, store, queue });
		const history = new CanvasHistory(
			canvasVersionStorage(projectId),
			document,
		);
		const autosaver = createAutosaver({
			projectId,
			read: history.latest,
			onSaved: ({ script, store, generation }) => {
				if (isSaveFailedShowing()) toast.dismiss(SAVE_FAILED_TOAST.id);
				toast.custom(() => <SavedToast />, SAVED_TOAST);
				history
					.record({ script, store, generation })
					.catch((error: unknown) =>
						toastError(error, "Saving this version failed"),
					);
			},
			onError: (error) => toastError(error, "Save failed", SAVE_FAILED_TOAST),
		});
		return { editor, autosaver, history };
	});

	useEffect(
		() => () => {
			autosaver.flush();
			// Back and forward reopen the page Next cached, which holds the project as it was first opened.
			router.refresh();
		},
		[autosaver, router],
	);

	useEffect(() => onPageHidden(autosaver.flush), [autosaver]);

	useEffect(
		() =>
			warnBeforeUnload(
				() => history.getState().preview !== null || !autosaver.isSaved(),
			),
		[autosaver, history],
	);

	useEffect(() => store.subscribe(autosaver.schedule), [store, autosaver]);

	useEffect(() => history.subscribe(autosaver.schedule), [history, autosaver]);

	useEffect(() => {
		let lastRevision = queue.getResultRevision();
		return queue.subscribe(() => {
			const revision = queue.getResultRevision();
			if (revision === lastRevision) return;
			lastRevision = revision;
			autosaver.schedule();
		});
	}, [queue, autosaver]);

	return { editor, history, onDocumentChange: autosaver.schedule };
}
