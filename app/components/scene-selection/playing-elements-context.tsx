"use client";

import { useState, type ReactNode } from "react";
import { createStore, type StoreApi } from "zustand/vanilla";
import { createStoreContext } from "@/lib/store/create-store-context";

// A store instead of a context value, so only the cards that start or stop playing re-render.
const [
	PlayingElementsContext,
	usePlayingElementsStore,
	usePlayingElementsSelector,
] = createStoreContext<StoreApi<ReadonlySet<string>>>("PlayingElementsContext");

export { usePlayingElementsStore };

export function useIsPlayingElement(elementId: string): boolean {
	return usePlayingElementsSelector((store) => store.getState().has(elementId));
}

export function PlayingElementsProvider({ children }: { children: ReactNode }) {
	const [store] = useState(() =>
		createStore<ReadonlySet<string>>(() => new Set()),
	);
	return (
		<PlayingElementsContext value={store}>{children}</PlayingElementsContext>
	);
}
