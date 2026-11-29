import type { Editor } from "slate";
import { HistoryEditor } from "slate-history";
import { removeProjectAssets } from "@/lib/canvas/asset-ops";
import { getAssets, referenceUrls } from "@/lib/canvas/assets";
import { isProjectAsset } from "@/lib/canvas/guards";
import { extractStoreSnapshot, type ProjectStore } from "./store";

/** A references asset counts only while it holds one. */
export const hasResettableAssets = (nodes: readonly unknown[]): boolean =>
	referenceUrls(nodes).length > 0 ||
	getAssets(nodes).some(
		(asset) => isProjectAsset(asset) && asset.type !== "asset_references",
	);

/** Outside undo history, so the toast's Undo is the one way back to the brief and settings too. */
function withoutHistory(editor: Editor, change: () => void): void {
	HistoryEditor.withoutSaving(editor, change);
	editor.history = { undos: [], redos: [] };
}

export function resetProject(editor: Editor, store: ProjectStore): () => void {
	const snapshot = extractStoreSnapshot(store);
	store.getState().reset();
	let restoreAssets = () => {};
	withoutHistory(editor, () => {
		restoreAssets = removeProjectAssets(editor);
	});
	return () => {
		store.setState(snapshot);
		withoutHistory(editor, restoreAssets);
	};
}
