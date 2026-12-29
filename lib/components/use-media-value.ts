"use client";

import { useCallback, useSyncExternalStore } from "react";

interface MediaEvents {
	addEventListener(event: string, listener: () => void): void;
	removeEventListener(event: string, listener: () => void): void;
}

export function useMediaValue<M extends MediaEvents, T>(
	media: M | null,
	events: readonly string[],
	read: (media: M) => T,
	fallback: T,
): T {
	const subscribe = useCallback(
		(notify: () => void) => {
			if (!media) return () => {};
			for (const event of events) media.addEventListener(event, notify);
			return () => {
				for (const event of events) media.removeEventListener(event, notify);
			};
		},
		[media, events],
	);
	return useSyncExternalStore(
		subscribe,
		() => (media ? read(media) : fallback),
		() => fallback,
	);
}
