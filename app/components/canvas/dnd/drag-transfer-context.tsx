import type { StoreApi } from "zustand/vanilla";
import type { DragTransfer } from "@/lib/canvas/drag-ops";
import { createStoreContext } from "@/lib/store/create-store-context";

// A store, not a context value, so a drag-over re-renders only the blocks in scenes whose drop index changes.
const [DragTransferContext, , useDragTransfer] = createStoreContext<
	StoreApi<DragTransfer | null>
>("DragTransferContext");
export { DragTransferContext };

/** Where an incoming cross-scene drag would land in this scene, if anywhere. */
export function useDropIndex(sceneId: string): number | null {
	return useDragTransfer((store) => {
		const transfer = store.getState();
		return transfer?.sceneId === sceneId ? transfer.atIndex : null;
	});
}
