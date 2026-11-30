import { useId, useState } from "react";
import { createEditor } from "slate";
import { withHistory } from "slate-history";
import type { CanvasEditor } from "@/lib/canvas/types";
import { resolveDefaultModels } from "@/lib/connectors/models";
import { applyScriptToEditor } from "@/lib/project/apply-script";
import { useProjectStoreHandle } from "@/lib/project/project-store-provider";
import { useAccountStoreHandle } from "@/lib/user/account-store-provider";
import { withCanvas } from "../plugins/with-canvas";
import { withMediaDrafts } from "../plugins/with-media-drafts";

export function useEditorSetup(script: string): CanvasEditor {
	const project = useProjectStoreHandle();
	const account = useAccountStoreHandle();
	// Scene ids render as data-scene-id, so the server render and hydration must mint the same ones.
	const idPrefix = useId();
	const [editor] = useState(() => {
		const created = withMediaDrafts(withCanvas(withHistory(createEditor())));
		created.defaultModels = () =>
			resolveDefaultModels({
				project: project.getState().models,
				account: account.getState().models,
			});
		applyScriptToEditor(created, script, (index) => `${idPrefix}${index}`);
		return created;
	});
	return editor;
}
