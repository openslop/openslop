import { describe, expect, it, vi } from "vitest";
import type { AssetResult } from "@/lib/connectors/types";
import { inputsFor } from "./_graph";
import { readyOutcome, generationOf } from "./_generations";
import {
	failedOutcome,
	EMPTY_GENERATION,
	versionOf,
	GenerationStore,
	type ElementGeneration,
} from "../element-generation";

const result = (imageUrl: string): AssetResult => ({
	imageUrl,
	durationSec: 0,
});

const commit = (store: GenerationStore, id: string, url: string) =>
	store.commit({
		elementId: id,
		elementType: "image",
		connectorType: "image",
		inputs: inputsFor(url),
		result: result(url),
		pinned: false,
	});

const generating = { state: "generating", startedAt: expect.any(Number) };

describe("GenerationStore", () => {
	it("reports an unknown element as idle and empty", () => {
		expect(new GenerationStore().get("nope")).toEqual<ElementGeneration>({
			status: { state: "idle" },
			outcome: { state: "empty" },
		});
	});

	it("restores saved outcomes as idle", () => {
		const ready = readyOutcome(result("a.png"), { pinned: true });
		const store = new GenerationStore({ a: ready });
		expect(store.get("a")).toEqual(generationOf(ready));
	});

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
		expect(store.getResultChangeCount()).toBe(0);

		store.enqueue("a");
		expect(store.getResultChangeCount()).toBe(0);

		commit(store, "a", "a.png");
		expect(store.getResultChangeCount()).toBe(1);

		store.start("a");
		expect(store.getResultChangeCount()).toBe(1);

		store.setOutcome("a", failedOutcome("boom"));
		expect(store.getResultChangeCount()).toBe(2);

		store.setOutcome("a", failedOutcome("again"));
		expect(store.getResultChangeCount()).toBe(2);

		commit(store, "a", "b.png");
		store.remove("a");
		expect(store.getResultChangeCount()).toBe(4);
	});

	it("runs a job on top of a result, which stays on screen", () => {
		const store = new GenerationStore();
		commit(store, "a", "a.png");

		store.enqueue("a");
		expect(versionOf(store.get("a"))?.result).toEqual(result("a.png"));

		store.start("a");
		expect(store.get("a")).toMatchObject({
			status: generating,
			outcome: { state: "ready" },
		});
	});

	it("drops a prior failure once its retry is queued", () => {
		const store = new GenerationStore();
		store.settle("a", failedOutcome("boom"));

		store.enqueue("a");

		expect(store.get("a")).toEqual<ElementGeneration>({
			status: { state: "queued" },
			outcome: { state: "empty" },
		});
	});

	it("replaces a result with the failure that ends its job", () => {
		const store = new GenerationStore();
		commit(store, "a", "a.png");
		store.start("a");

		store.settle("a", failedOutcome("boom"));

		expect(store.get("a")).toEqual(generationOf(failedOutcome("boom")));
		expect(versionOf(store.get("a"))).toBeNull();
	});

	it("keeps a settled outcome on reset but forgets an untouched element", () => {
		const store = new GenerationStore();
		commit(store, "kept", "kept.png");
		store.start("kept");
		store.enqueue("bare");

		store.resetToIdle("kept");
		store.resetToIdle("bare");

		expect(store.get("kept")).toMatchObject({
			status: { state: "idle" },
			outcome: { state: "ready", result: result("kept.png") },
		});
		expect(store.ids()).toEqual(["kept"]);
	});

	it("reports each commit as the version it produced", () => {
		const store = new GenerationStore();
		expect(
			store.commit({
				elementId: "a",
				elementType: "image",
				connectorType: "image",
				inputs: inputsFor("a.png"),
				result: result("a.png"),
				pinned: false,
			}),
		).toMatchObject({ elementId: "a", connectorType: "image", pinned: false });
	});

	it("counts active and generated elements separately", () => {
		const store = new GenerationStore();
		commit(store, "done", "done.png");
		store.start("running");
		store.enqueue("waiting");

		expect(store.isBusy()).toBe(true);
		expect(store.getActiveCount()).toBe(2);
		expect(store.getGeneratedCount()).toBe(1);
	});

	it("notifies subscribers until they unsubscribe", () => {
		const store = new GenerationStore();
		let calls = 0;
		const unsubscribe = store.subscribe(() => {
			calls++;
		});

		store.notify();
		expect(calls).toBe(1);

		unsubscribe();
		store.notify();
		expect(calls).toBe(1);
	});

	it("adopts a whole result set and drops what is not in it", () => {
		const store = new GenerationStore();
		commit(store, "a", "https://cdn/a.png");
		const listener = vi.fn();
		store.subscribe(listener);

		store.replaceAll({ b: store.get("a").outcome });

		expect(store.ids()).toEqual(["b"]);
		expect(store.get("a")).toEqual(EMPTY_GENERATION);
		expect(listener).toHaveBeenCalledTimes(1);
	});
});
