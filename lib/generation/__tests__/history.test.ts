import { describe, expect, it, vi } from "vitest";
import { ElementHistory } from "../history";
import { inputsFor } from "./_graph";
import { AT, storageOf } from "./_history";
import type { CommittedVersion, ElementVersion } from "../versions";

const { toastError } = vi.hoisted(() => ({ toastError: vi.fn() }));
vi.mock("@/lib/toast-error", () => ({ toastError }));

const EARLIER = "2025-12-01T00:00:00.000Z";
const LATER = "2026-02-02T00:00:00.000Z";

const version = (prompt: string, url = `${prompt}.png`): CommittedVersion => ({
	elementId: "a",
	elementType: "image",
	inputs: inputsFor(prompt),
	result: { imageUrl: url, durationSec: 0 },
	pinned: false,
});

const dated = (
	committed: CommittedVersion,
	createdAt = AT,
): ElementVersion => ({ ...committed, createdAt });

const stored = dated(version("kept"));

describe("ElementHistory", () => {
	it("files a version once storage has dated it", async () => {
		const storage = storageOf();
		const history = new ElementHistory(storage);
		const listener = vi.fn();
		history.subscribe(listener);

		await history.record(version("a"));

		expect(storage.write).toHaveBeenCalledWith(version("a"));
		expect(history.get("a")).toEqual([dated(version("a"))]);
		expect(listener).toHaveBeenCalledTimes(1);
	});

	it("keeps each version the same inputs made, newest last", async () => {
		const history = new ElementHistory(storageOf());

		await history.record(version("a"));
		await history.record(version("a", "redone.png"));

		expect(history.get("a")).toEqual([
			dated(version("a")),
			dated(version("a", "redone.png")),
		]);
	});

	it("keeps one version per result, overwriting the same result recorded again", async () => {
		const history = new ElementHistory(storageOf());

		await history.record(version("a"));
		await history.record(version("a"));

		expect(history.get("a")).toEqual([dated(version("a"))]);
	});

	it("keeps one result made current under different inputs as a version of each", async () => {
		const history = new ElementHistory(storageOf());

		await history.record(version("a"));
		await history.record(version("b", "a.png"));

		expect(history.get("a")).toEqual([
			dated(version("a")),
			dated(version("b", "a.png")),
		]);
	});

	it("keeps versions recorded while the read was in flight, in date order", async () => {
		const old = dated(version("old"), EARLIER);
		const same = dated(version("same"));
		const added = dated(version("new"), LATER);
		const read = Promise.withResolvers<ElementVersion[]>();
		const storage = storageOf(() => read.promise);
		vi.mocked(storage.write).mockResolvedValueOnce(added);
		const history = new ElementHistory(storage);

		history.load("a");
		await history.record(version("new"));
		await history.record(version("same"));
		read.resolve([same, old]);
		await vi.waitFor(() => expect(history.status("a")).toBe("ready"));

		expect(history.get("a")).toEqual([old, same, added]);
	});

	it("surfaces a failed write and files nothing", async () => {
		const history = new ElementHistory({
			read: () => Promise.resolve([]),
			write: () => Promise.reject(new Error("denied")),
		});

		await history.record(version("a"));

		expect(history.get("a")).toEqual([]);
		expect(toastError).toHaveBeenCalledWith(
			expect.any(Error),
			"Saving this version failed",
		);
	});

	it("reads an element's stored versions once, on demand", async () => {
		const read = vi.fn().mockResolvedValue([stored]);
		const history = new ElementHistory(storageOf(read));

		expect(history.status("a")).toBe("loading");
		history.load("a");
		history.load("a");
		await vi.waitFor(() => expect(history.status("a")).toBe("ready"));
		history.load("a");

		expect(read).toHaveBeenCalledTimes(1);
		expect(history.get("a")).toEqual([stored]);
	});

	it("reports a failed read and retries it on the next call", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const read = vi
			.fn()
			.mockRejectedValueOnce(new Error("offline"))
			.mockResolvedValue([stored]);
		const history = new ElementHistory(storageOf(read));

		history.load("a");
		await vi.waitFor(() => expect(history.status("a")).toBe("failed"));

		const statuses: string[] = [];
		history.subscribe(() => statuses.push(history.status("a")));
		history.load("a");
		await vi.waitFor(() => expect(statuses).toEqual(["loading", "ready"]));
		expect(history.get("a")).toEqual([stored]);
	});
});
