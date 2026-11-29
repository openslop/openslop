// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { prefetch as PrefetchFn } from "remotion";
import type {
	ResolvedElement,
	Sequence,
	RenderLayout,
} from "@/lib/render/types";
import { DEFAULT_CAPTION_STYLE } from "@/lib/captions/caption-style";
import { toastError } from "@/lib/toast-error";
import {
	awaitPrefetch,
	collectUrls,
	reconcilePrefetch,
	useAssetPrefetch,
} from "../use-asset-prefetch";

const remotionPrefetch = vi.hoisted(() => vi.fn<typeof PrefetchFn>());

vi.mock("remotion", () => {
	if (!remotionPrefetch.getMockImplementation())
		throw new Error("Loading chunk remotion failed");
	return { prefetch: remotionPrefetch };
});
vi.mock("@/lib/toast-error", () => ({ toastError: vi.fn() }));

type PrefetchHandle = ReturnType<typeof PrefetchFn>;

function handleRejecting(): PrefetchHandle {
	return {
		free: vi.fn(),
		waitUntilDone: () => Promise.reject(new Error("HTTP error, status = 404")),
	} as unknown as PrefetchHandle;
}

function el(url: string): ResolvedElement {
	return {
		id: url,
		type: "image",
		role: "foreground",
		layer: "visual",
		sceneId: "s1",
		sceneNumber: 1,
		prompt: "",
		url,
		trimDurationSec: 1,
		mediaDurationSec: 0,
		trimStartSec: 0,
		loops: 1,
		loop: false,
		volume: 1,
		motion: "none",
	};
}

function seq(element: ResolvedElement): Sequence {
	return { element, start: 0, duration: 1, minDuration: 0 };
}

function layout(partial: Partial<RenderLayout>): RenderLayout {
	return {
		series: [],
		sequences: {},
		fps: 30,
		width: 1920,
		height: 1080,
		totalDurationSec: 1,
		totalFrames: 30,
		captions: true,
		captionStyle: DEFAULT_CAPTION_STYLE,
		transitionType: "none",
		filmGrain: false,
		rgbSplit: false,
		transitionDurationSec: 0,
		...partial,
	};
}

function fakeHandle(): PrefetchHandle {
	return {
		free: vi.fn(),
		waitUntilDone: () => Promise.resolve("done"),
	} as unknown as PrefetchHandle;
}

describe("collectUrls", () => {
	it("collects urls from series and sequences, deduped", () => {
		const urls = collectUrls(
			layout({
				series: [seq(el("a")), seq(el("b"))],
				sequences: {
					music: [seq(el("a")), seq(el("c"))],
					sound: undefined,
				},
			}),
		);
		expect([...urls].sort()).toEqual(["a", "b", "c"]);
	});

	it("returns an empty set for an empty layout", () => {
		expect(collectUrls(layout({})).size).toBe(0);
	});
});

describe("reconcilePrefetch", () => {
	it("prefetches newly required urls", () => {
		const active = new Map<string, PrefetchHandle>();
		const prefetch = vi.fn(() => fakeHandle());
		reconcilePrefetch(
			new Set(["a", "b"]),
			active,
			prefetch as unknown as typeof PrefetchFn,
		);
		expect(prefetch).toHaveBeenCalledTimes(2);
		expect([...active.keys()].sort()).toEqual(["a", "b"]);
	});

	it("frees and removes handles for urls no longer desired", () => {
		const stale = fakeHandle();
		const active = new Map<string, PrefetchHandle>([["old", stale]]);
		reconcilePrefetch(
			new Set<string>(),
			active,
			vi.fn() as unknown as typeof PrefetchFn,
		);
		expect(stale.free).toHaveBeenCalledTimes(1);
		expect(active.has("old")).toBe(false);
	});

	it("does not re-prefetch already-active urls", () => {
		const existing = fakeHandle();
		const active = new Map<string, PrefetchHandle>([["a", existing]]);
		const prefetch = vi.fn(() => fakeHandle());
		reconcilePrefetch(
			new Set(["a"]),
			active,
			prefetch as unknown as typeof PrefetchFn,
		);
		expect(prefetch).not.toHaveBeenCalled();
		expect(existing.free).not.toHaveBeenCalled();
		expect(active.get("a")).toBe(existing);
	});

	it("simultaneously frees stale handles and adds new ones in one pass", () => {
		const stale = fakeHandle();
		const active = new Map<string, PrefetchHandle>([["old", stale]]);
		const prefetch = vi.fn(() => fakeHandle());
		reconcilePrefetch(
			new Set(["new"]),
			active,
			prefetch as unknown as typeof PrefetchFn,
		);
		expect(stale.free).toHaveBeenCalledTimes(1);
		expect(active.has("old")).toBe(false);
		expect(active.has("new")).toBe(true);
	});
});

describe("awaitPrefetch", () => {
	it("resolves once all handles are done", async () => {
		await expect(
			awaitPrefetch([fakeHandle(), fakeHandle()]),
		).resolves.toBeUndefined();
	});

	it("does not reject when a single asset fails to prefetch", async () => {
		// A 404/CORS/network failure on one asset must not short-circuit the wait
		// on the others (Promise.all would reject and reveal the player early).
		await expect(
			awaitPrefetch([fakeHandle(), handleRejecting(), fakeHandle()]),
		).resolves.toBeUndefined();
	});

	it("waits for every handle to settle before resolving", async () => {
		const order: string[] = [];
		const slow = {
			free: vi.fn(),
			waitUntilDone: () =>
				new Promise((res) =>
					queueMicrotask(() => {
						order.push("slow");
						res("done");
					}),
				),
		} as unknown as PrefetchHandle;
		const failing = {
			free: vi.fn(),
			waitUntilDone: () => {
				order.push("fail");
				return Promise.reject(new Error("boom"));
			},
		} as unknown as PrefetchHandle;

		await awaitPrefetch([failing, slow]);
		expect(order).toEqual(["fail", "slow"]);
	});

	it("resolves immediately for an empty handle list", async () => {
		await expect(awaitPrefetch([])).resolves.toBeUndefined();
	});
});

describe("useAssetPrefetch", () => {
	const container = document.body.appendChild(document.createElement("div"));
	let root: Root;
	let ready: boolean;

	function Reader({ layout: current }: { layout: RenderLayout }) {
		ready = useAssetPrefetch(current);
		return null;
	}

	const render = (urls = ["a"]) =>
		act(() =>
			root.render(
				createElement(Reader, {
					layout: layout({ series: urls.map((url) => seq(el(url))) }),
				}),
			),
		);

	const settle = () => act(() => new Promise((resolve) => setTimeout(resolve)));

	beforeEach(() => {
		root = createRoot(container);
	});

	afterEach(() => act(() => root.unmount()));

	it("stays not ready and tells the user when the player cannot load", async () => {
		render();
		await settle();

		expect(ready).toBe(false);
		expect(toastError).toHaveBeenCalledWith(
			expect.any(Error),
			"Couldn't load the player",
			{ id: "player-load" },
		);
	});

	it("says nothing once the layout it was loading for is gone", async () => {
		render();
		act(() => root.render(null));
		await settle();

		expect(toastError).not.toHaveBeenCalled();
	});

	it("is not ready for a layout until every asset it plays is prefetched", async () => {
		remotionPrefetch.mockImplementation((url) =>
			url === "b"
				? {
						...fakeHandle(),
						waitUntilDone: () => new Promise<string>(() => {}),
					}
				: fakeHandle(),
		);
		render(["a"]);
		await settle();
		expect(ready).toBe(true);

		render(["b"]);
		expect(ready).toBe(false);
		await settle();

		render(["a"]);
		expect(ready).toBe(false);
		await settle();
		expect(ready).toBe(true);
	});
});
