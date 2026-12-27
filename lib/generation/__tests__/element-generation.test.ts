import { describe, expect, it, vi } from "vitest";
import type { AssetResult } from "@/lib/connectors/types";
import { inputsFor } from "./_graph";
import {
	failedOutcome,
	EMPTY_GENERATION,
	GenerationStore,
	versionOf,
} from "../element-generation";

const result = (imageUrl: string): AssetResult => ({
	imageUrl,
	durationSec: 0,
});

const commit = (store: GenerationStore, id: string, url: string) =>
	store.commit({
		elementId: id,
		elementType: "image",
		inputs: inputsFor(url),
		result: result(url),
		pinned: false,
	});

describe("GenerationStore", () => {
	it("saves only the outcomes, never a job in flight", () => {
		const store = new GenerationStore();
		commit(store, "a", "a.png");
		store.start("a");
		store.enqueue("b");

		expect(store.outcomes()).toEqual({
			a: store.get("a").outcome,
			b: { state: "empty" },
		});
	});

	it("counts a result change only when a result actually changes", () => {
		const store = new GenerationStore();
		expect(store.getResultRevision()).toBe(0);

		store.enqueue("a");
		expect(store.getResultRevision()).toBe(0);

		commit(store, "a", "a.png");
		expect(store.getResultRevision()).toBe(1);

		store.start("a");
		expect(store.getResultRevision()).toBe(1);

		store.setOutcome("a", failedOutcome("boom"));
		expect(store.getResultRevision()).toBe(2);

		store.setOutcome("a", failedOutcome("again"));
		expect(store.getResultRevision()).toBe(2);

		commit(store, "a", "b.png");
		expect(store.getResultRevision()).toBe(3);
	});

	it("keeps a settled outcome on reset but forgets an untouched element", () => {
		const store = new GenerationStore();
		commit(store, "kept", "kept.png");
		store.start("kept");
		store.enqueue("bare");

		store.dropJob("kept");
		store.dropJob("bare");

		expect(store.get("kept")).toMatchObject({
			job: null,
			outcome: { state: "ready", result: result("kept.png") },
		});
		expect(store.ids()).toEqual(["kept"]);
	});

	it("adopts a whole result set and drops what is not in it", () => {
		const store = new GenerationStore();
		commit(store, "a", "https://cdn/a.png");
		const listener = vi.fn();
		store.subscribe(listener);

		store.replaceOutcomes({ b: store.get("a").outcome });

		expect(store.ids()).toEqual(["b"]);
		expect(store.get("a")).toEqual(EMPTY_GENERATION);
		expect(listener).toHaveBeenCalledTimes(1);
	});

	it("pins the current result in place", () => {
		const store = new GenerationStore();
		commit(store, "a", "a.png");

		store.pin("a");

		expect(versionOf(store.get("a"))).toMatchObject({
			pinned: true,
			result: result("a.png"),
		});
	});

	it("refuses to pin an element with nothing to keep", () => {
		expect(() => new GenerationStore().pin("empty")).toThrow(
			"There is no result here to keep",
		);
	});
});
