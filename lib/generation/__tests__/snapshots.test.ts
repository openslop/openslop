import { describe, expect, it, vi } from "vitest";
import type { AssetResult } from "@/lib/connectors/types";
import { inputsFor } from "./_graph";
import { failedOutcome, heldOutcome } from "./_snapshots";
import {
	EMPTY_SNAPSHOT,
	heldOf,
	SnapshotStore,
	type ElementSnapshot,
} from "../snapshots";

const result = (imageUrl: string): AssetResult => ({
	imageUrl,
	durationSec: 0,
});

const commit = (store: SnapshotStore, id: string, url: string) =>
	store.commit({
		elementId: id,
		elementType: "image",
		connectorType: "image",
		inputs: inputsFor(url),
		result: result(url),
		pinned: false,
	});

const generating = { status: "generating", startedAt: 4 } as const;

describe("SnapshotStore", () => {
	it("reports an unknown element as idle and empty", () => {
		expect(new SnapshotStore().get("nope")).toEqual<ElementSnapshot>({
			job: { status: "idle" },
			outcome: { state: "empty" },
		});
	});

	it("restores saved outcomes as idle", () => {
		const held = heldOutcome(result("a.png"), { pinned: true });
		const store = new SnapshotStore({ a: held });
		expect(store.get("a")).toEqual({ job: { status: "idle" }, outcome: held });
	});

	it("saves only the outcomes, never a job in flight", () => {
		const store = new SnapshotStore();
		commit(store, "a", "a.png");
		store.setJob("a", generating);
		store.setJob("b", { status: "queued" });

		expect(store.outcomes()).toEqual({
			a: store.get("a").outcome,
			b: { state: "empty" },
		});
	});

	it("bumps the result version only when a held result actually changes", () => {
		const store = new SnapshotStore();
		expect(store.getResultVersion()).toBe(0);

		store.setJob("a", { status: "queued" });
		expect(store.getResultVersion()).toBe(0);

		commit(store, "a", "a.png");
		expect(store.getResultVersion()).toBe(1);

		store.setJob("a", generating);
		expect(store.getResultVersion()).toBe(1);

		store.setOutcome("a", failedOutcome("boom"));
		expect(store.getResultVersion()).toBe(2);

		store.setOutcome("a", failedOutcome("again"));
		expect(store.getResultVersion()).toBe(2);

		commit(store, "a", "b.png");
		store.remove("a");
		expect(store.getResultVersion()).toBe(4);
	});

	it("runs a job on top of a held result, which stays on screen", () => {
		const store = new SnapshotStore();
		commit(store, "a", "a.png");

		store.setJob("a", { status: "queued" });
		expect(heldOf(store.get("a"))?.result).toEqual(result("a.png"));

		store.setJob("a", generating);
		expect(store.get("a")).toMatchObject({
			job: generating,
			outcome: { state: "held" },
		});
	});

	it("keeps a prior failure while the retry runs", () => {
		const store = new SnapshotStore();
		store.settle("a", failedOutcome("boom"));

		store.setJob("a", generating);

		expect(store.get("a")).toEqual({
			job: generating,
			outcome: failedOutcome("boom"),
		});
	});

	it("replaces a held result with the failure that ends its job", () => {
		const store = new SnapshotStore();
		commit(store, "a", "a.png");
		store.setJob("a", generating);

		store.settle("a", failedOutcome("boom"));

		expect(store.get("a")).toEqual({
			job: { status: "idle" },
			outcome: failedOutcome("boom"),
		});
		expect(heldOf(store.get("a"))).toBeNull();
	});

	it("keeps a settled outcome on reset but forgets an untouched element", () => {
		const store = new SnapshotStore();
		commit(store, "kept", "kept.png");
		store.setJob("kept", generating);
		store.setJob("bare", { status: "queued" });

		store.resetToIdle("kept");
		store.resetToIdle("bare");

		expect(store.get("kept")).toMatchObject({
			job: { status: "idle" },
			outcome: { state: "held", held: { result: result("kept.png") } },
		});
		expect(store.ids()).toEqual(["kept"]);
	});

	it("reports each commit as the version it produced", () => {
		const store = new SnapshotStore();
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
		const store = new SnapshotStore();
		commit(store, "done", "done.png");
		store.setJob("running", generating);
		store.setJob("waiting", { status: "queued" });

		expect(store.isBusy()).toBe(true);
		expect(store.getActiveCount()).toBe(2);
		expect(store.getGeneratedCount()).toBe(1);
	});

	it("notifies subscribers until they unsubscribe", () => {
		const store = new SnapshotStore();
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
		const store = new SnapshotStore();
		commit(store, "a", "https://cdn/a.png");
		const listener = vi.fn();
		store.subscribe(listener);

		store.replaceAll({ b: store.get("a").outcome });

		expect(store.ids()).toEqual(["b"]);
		expect(store.get("a")).toEqual(EMPTY_SNAPSHOT);
		expect(listener).toHaveBeenCalledTimes(1);
	});
});
