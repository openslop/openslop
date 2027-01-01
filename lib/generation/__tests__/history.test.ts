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
			...storageOf(),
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

	it("hands a duplicate the original's stored versions as its own, in their order", async () => {
		const older = {
			...version("older"),
			createdAt: "2025-12-01T00:00:00.000Z",
		};
		const copies = [stored, older].map((original) => ({
			...original,
			elementId: "b",
		}));
		const storage = { ...storageOf(), copy: vi.fn().mockResolvedValue(copies) };
		const history = new ElementHistory(storage);
		await history.record(version("a"));

		await history.duplicate({ fromId: "a", toId: "b" });

		expect(storage.copy).toHaveBeenCalledWith("a", "b");
		expect(history.status("b")).toBe("ready");
		expect(history.get("b")).toEqual([copies[1], copies[0]]);
		expect(history.get("a")).toEqual([{ ...version("a"), createdAt: AT }]);
	});

	it("surfaces a failed copy and leaves the duplicate's history empty", async () => {
		const history = new ElementHistory({
			...storageOf(),
			copy: () => Promise.reject(new Error("denied")),
		});

		await history.duplicate({ fromId: "a", toId: "b" });

		expect(history.status("b")).toBe("ready");
		expect(history.get("b")).toEqual([]);
		expect(toastError).toHaveBeenCalledWith(
			expect.any(Error),
			"Copying this element's history failed",
		);
	});
});
