import { describe, expect, it, vi } from "vitest";
import { ElementHistory } from "../history";
import { inputsFor } from "./_graph";
import { AT, storageOf } from "./_history";
import type { CommittedVersion, ElementVersion } from "../versions";

const { toastError } = vi.hoisted(() => ({ toastError: vi.fn() }));
vi.mock("@/lib/toast-error", () => ({ toastError }));

const version = (prompt: string): CommittedVersion => ({
	elementId: "a",
	elementType: "image",
	connectorType: "image",
	inputs: inputsFor(prompt),
	result: { imageUrl: `${prompt}.png`, durationSec: 0 },
	pinned: false,
});

const stored: ElementVersion = { ...version("kept"), createdAt: AT };

describe("ElementHistory", () => {
	it("files a version once storage has dated it", async () => {
		const storage = storageOf();
		const history = new ElementHistory(storage);
		const listener = vi.fn();
		history.subscribe(listener);

		await history.record(version("a"));

		expect(storage.write).toHaveBeenCalledWith(version("a"));
		expect(history.get("a")).toEqual([{ ...version("a"), createdAt: AT }]);
		expect(listener).toHaveBeenCalledTimes(1);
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
		await Promise.all([history.load("a"), history.load("a")]);
		await history.load("a");

		expect(read).toHaveBeenCalledTimes(1);
		expect(history.status("a")).toBe("ready");
		expect(history.get("a")).toEqual([stored]);
	});

	it("reports a failed read and retries it on the next call", async () => {
		const read = vi
			.fn()
			.mockRejectedValueOnce(new Error("offline"))
			.mockResolvedValue([stored]);
		const history = new ElementHistory(storageOf(read));

		await expect(history.load("a")).rejects.toThrow("offline");
		expect(history.status("a")).toBe("failed");

		const statuses: string[] = [];
		history.subscribe(() => statuses.push(history.status("a")));
		await history.load("a");
		expect(statuses).toEqual(["loading", "ready"]);
		expect(history.get("a")).toEqual([stored]);
	});
});
