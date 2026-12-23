"use client";

import { useSyncExternalStore } from "react";
import { createRequiredContext } from "@/lib/components/create-required-context";

export function createStoreContext<
	T extends { subscribe: (onChange: () => void) => () => void },
>(name: string) {
	const [Context, useStore] = createRequiredContext<T>(name);

	function useStoreSelector<S>(selector: (store: T) => S): S {
		const store = useStore();
		const read = () => selector(store);
		return useSyncExternalStore(store.subscribe, read, read);
	}

	return [Context, useStore, useStoreSelector] as const;
}
