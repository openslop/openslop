"use client";

import { useCallback, useSyncExternalStore } from "react";

/** A value read from a media element, re-read whenever one of `events` fires. */
export function useMediaValue<M extends EventTarget, T>(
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
