import { useEffect, useRef, useState } from "react";
import type { prefetch as PrefetchFn } from "remotion";
import { memoAsync } from "@/lib/memo-async";
import type { RenderLayout } from "@/lib/render/types";
import { toastError } from "@/lib/toast-error";

type PrefetchHandle = ReturnType<typeof PrefetchFn>;

const loadPrefetch = memoAsync(
	() => import("remotion").then((remotion) => remotion.prefetch),
	() => "remotion",
);

export function collectUrls(layout: RenderLayout): Set<string> {
	const urls = new Set<string>();
	for (const { element } of layout.series) urls.add(element.url);
	for (const list of Object.values(layout.sequences))
		if (list) for (const { element } of list) urls.add(element.url);
	return urls;
}

/**
 * Frees handles for URLs no longer needed and prefetches newly required ones,
 * mutating `active` in place.
 */
export function reconcilePrefetch(
	desired: Set<string>,
	active: Map<string, PrefetchHandle>,
	prefetch: typeof PrefetchFn,
): void {
	for (const [url, handle] of active) {
		if (!desired.has(url)) {
			handle.free();
			active.delete(url);
		}
	}
	for (const url of desired) {
		if (!active.has(url)) active.set(url, prefetch(url));
	}
}

export async function awaitPrefetch(handles: PrefetchHandle[]): Promise<void> {
	await Promise.allSettled(handles.map((handle) => handle.waitUntilDone()));
}

export function useAssetPrefetch(layout: RenderLayout): boolean {
	const activeRef = useRef(new Map<string, PrefetchHandle>());
	const [prefetched, setPrefetched] = useState<ReadonlySet<string>>();

	useEffect(() => {
		let cancelled = false;
		const urls = collectUrls(layout);

		loadPrefetch()
			.then(async (prefetch) => {
				if (cancelled) return;
				const active = activeRef.current;
				reconcilePrefetch(urls, active, prefetch);
				// A freed handle no longer counts as prefetched.
				setPrefetched(
					(done) => done && new Set([...done].filter((url) => urls.has(url))),
				);
				await awaitPrefetch([...active.values()]);
				if (!cancelled) setPrefetched(urls);
			})
			.catch((error: unknown) => {
				if (!cancelled)
					toastError(error, "Couldn't load the player", {
						id: "player-load",
					});
			});

		return () => {
			cancelled = true;
		};
	}, [layout]);

	useEffect(() => {
		const active = activeRef.current;
		return () => {
			for (const handle of active.values()) handle.free();
			active.clear();
		};
	}, []);

	return (
		prefetched !== undefined &&
		[...collectUrls(layout)].every((url) => prefetched.has(url))
	);
}
