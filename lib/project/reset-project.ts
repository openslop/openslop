import type { Editor } from "slate";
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

export function resetProject(editor: Editor, store: ProjectStore): () => void {
	const snapshot = extractStoreSnapshot(store);
	store.getState().reset();
	const restoreAssets = removeProjectAssets(editor);
	return () => {
		store.setState(snapshot);
		restoreAssets();
	};
}
