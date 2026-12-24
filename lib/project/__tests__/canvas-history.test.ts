import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	AUTOSAVE_DEBOUNCE_MS,
	createAutosaver,
	type Autosaver,
} from "../autosave";
import {
	CanvasHistory,
	FOLD_WINDOW_MS,
	type CanvasVersion,
	type CanvasVersionStorage,
} from "../canvas-history";
import type { ProjectDocument } from "../project-document";
import type { SavedProject } from "../saved-project";
import { ProjectDataSchema } from "../store";

const saveProject = vi.hoisted(() => vi.fn());
vi.mock("../api", () => ({ saveProject }));

/** A version is identified by its script here; the other fields ride along. */
const content = (script: string): SavedProject => ({
	script,
	store: ProjectDataSchema.parse({}),
	generation: {},
});

function fakeStorage() {
	const rows = new Map<string, SavedProject>();
	let next = 0;
	const version = (id: string): CanvasVersion => ({
		id,
		updatedAt: `updated-${id}`,
	});
	const storage: CanvasVersionStorage & { rows: typeof rows } = {
		rows,
		list: () => Promise.resolve([...rows.keys()].reverse().map(version)),
		read: (id) => {
			const row = rows.get(id);
			return row === undefined
				? Promise.reject(new Error(`No version ${id}`))
				: Promise.resolve(row);
		},
		create: (body) => {
			const id = `v${++next}`;
			rows.set(id, body);
			return Promise.resolve(version(id));
		},
		update: (id, body) => {
			rows.set(id, body);
			return Promise.resolve(version(id));
		},
	};
	return storage;
}

function fakeDocument() {
	let live = content("live");
	const document: ProjectDocument & { current: () => SavedProject } = {
		current: () => live,
		read: () => live,
		write: (next) => {
			live = next;
		},
		meta: () => ({ name: "Untitled", thumbnail_url: null }),
	};
	return document;
}

const fakeAutosaver = (): Autosaver => ({
	schedule: vi.fn(),
	flush: vi.fn(),
	isSaved: vi.fn(() => true),
	suspend: vi.fn(),
	resume: vi.fn(),
	onProjectSaved: vi.fn(() => () => {}),
});

const ids = (history: CanvasHistory) =>
	history.getState().versions.map((version) => version.id);

describe("CanvasHistory", () => {
	let storage: ReturnType<typeof fakeStorage>;
	let document: ReturnType<typeof fakeDocument>;
	let autosaver: Autosaver;
	let history: CanvasHistory;

	beforeEach(() => {
		vi.useFakeTimers();
		storage = fakeStorage();
		document = fakeDocument();
		autosaver = fakeAutosaver();
		history = new CanvasHistory(storage, document, autosaver);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe("record", () => {
		it("folds saves that land inside the window into one version", async () => {
			await history.record(content("a"));
			vi.advanceTimersByTime(FOLD_WINDOW_MS - 1);
			await history.record(content("b"));

			expect(storage.rows.size).toBe(1);
			expect(storage.rows.get("v1")).toEqual(content("b"));
			expect(ids(history)).toEqual(["v1"]);
		});

		it("starts a new version once the window has passed", async () => {
			await history.record(content("a"));
			vi.advanceTimersByTime(FOLD_WINDOW_MS);
			await history.record(content("b"));

			expect(storage.rows.size).toBe(2);
			expect(ids(history)).toEqual(["v2", "v1"]);
		});

		it("folds into the version it created, not the top of a stale list", async () => {
			storage.rows.set("old", content("old"));
			const listed = Promise.withResolvers<CanvasVersion[]>();
			vi.spyOn(storage, "list").mockReturnValue(listed.promise);

			// The list query runs before the create commits, but resolves after it.
			const loading = history.load();
			await history.record(content("a"));
			listed.resolve([{ id: "old", updatedAt: "updated-old" }]);
			await loading;

			await history.record(content("b"));

			expect(storage.rows.get("old")).toEqual(content("old"));
			expect(storage.rows.get("v1")).toEqual(content("b"));
		});

		it("folds a save that lands while the previous one is still being written", async () => {
			const created = Promise.withResolvers<CanvasVersion>();
			vi.spyOn(storage, "create").mockImplementationOnce((body) => {
				storage.rows.set("slow", body);
				return created.promise;
			});

			const first = history.record(content("a"));
			const second = history.record(content("b"));
			created.resolve({ id: "slow", updatedAt: "updated-slow" });
			await Promise.all([first, second]);

			expect(storage.rows.size).toBe(1);
			expect(storage.rows.get("slow")).toEqual(content("b"));
			expect(ids(history)).toEqual(["slow"]);
		});

		it("starts a new version for the first save of a session", async () => {
			storage.rows.set("old", content("old"));
			await history.load();
			await history.record(content("a"));

			expect(ids(history)).toEqual(["v1", "old"]);
		});
	});

	describe("preview", () => {
		it("holds saving on what was on screen, then shows the version", async () => {
			await history.record(content("saved"));
			document.write(content("typed since"));
			const heldOn: SavedProject[] = [];
			vi.mocked(autosaver.suspend).mockImplementation(() => {
				heldOn.push(document.current());
			});

			await history.preview("v1");

			expect(heldOn).toEqual([content("typed since")]);
			expect(document.current()).toEqual(content("saved"));
			expect(history.getState().previewId).toBe("v1");
		});

		it("puts back what the canvas held before the preview", async () => {
			await history.record(content("saved"));
			document.write(content("typed since"));

			await history.preview("v1");
			history.backToLatest();

			expect(document.current()).toEqual(content("typed since"));
			expect(history.getState().previewId).toBeNull();
			expect(autosaver.resume).toHaveBeenCalledTimes(1);
			expect(autosaver.schedule).not.toHaveBeenCalled();
		});

		it("keeps the pre-preview state while switching between versions", async () => {
			await history.record(content("first"));
			vi.advanceTimersByTime(FOLD_WINDOW_MS);
			await history.record(content("second"));
			document.write(content("typed since"));

			await history.preview("v1");
			await history.preview("v2");
			history.backToLatest();

			expect(document.current()).toEqual(content("typed since"));
		});

		it("keeps saving edits after a version fails to open", async () => {
			autosaver = createAutosaver({
				projectId: "p1",
				document,
				onSaved: vi.fn(),
				onError: vi.fn(),
			});
			history = new CanvasHistory(storage, document, autosaver);

			await expect(history.preview("gone")).rejects.toThrow("No version gone");
			document.write(content("typed since"));
			autosaver.schedule();
			await vi.advanceTimersByTimeAsync(AUTOSAVE_DEBOUNCE_MS);

			expect(saveProject).toHaveBeenCalledWith(
				"p1",
				expect.objectContaining({ script: "typed since" }),
			);
		});
	});

	describe("restore", () => {
		it("keeps what is on screen and saves it forward", async () => {
			await history.record(content("old"));
			vi.advanceTimersByTime(FOLD_WINDOW_MS);
			await history.record(content("new"));

			await history.preview("v1");
			history.restore();

			expect(document.current()).toEqual(content("old"));
			expect(history.getState().previewId).toBeNull();
			expect(autosaver.schedule).toHaveBeenCalledTimes(1);
		});

		it("keeps edits made while previewing", async () => {
			await history.record(content("old"));
			vi.advanceTimersByTime(FOLD_WINDOW_MS);
			await history.record(content("new"));

			await history.preview("v1");
			document.write(content("old, edited"));
			history.restore();

			expect(document.current()).toEqual(content("old, edited"));
			expect(autosaver.schedule).toHaveBeenCalledTimes(1);
		});

		it("keeps the replaced state as its own version", async () => {
			await history.record(content("old"));
			vi.advanceTimersByTime(FOLD_WINDOW_MS);
			await history.record(content("new"));

			await history.preview("v1");
			history.restore();
			await history.record(content("old"));

			expect(storage.rows.get("v2")).toEqual(content("new"));
			expect(ids(history)).toEqual(["v3", "v2", "v1"]);
		});

		it("keeps the replaced state when its save is still being written", async () => {
			await history.record(content("old"));
			vi.advanceTimersByTime(FOLD_WINDOW_MS);
			await history.record(content("new"));
			const updated = Promise.withResolvers<CanvasVersion>();
			vi.spyOn(storage, "update").mockImplementationOnce((id, body) => {
				storage.rows.set(id, body);
				return updated.promise;
			});

			const saving = history.record(content("typed since"));
			await history.preview("v1");
			history.restore();
			updated.resolve({ id: "v2", updatedAt: "updated-v2" });
			await saving;
			await history.record(content("old"));

			expect(storage.rows.get("v2")).toEqual(content("typed since"));
			expect(ids(history)).toEqual(["v3", "v2", "v1"]);
		});
	});

	describe("load", () => {
		it("reports a failed read and retries on the next load", async () => {
			vi.spyOn(console, "error").mockImplementation(() => {});
			const failing = vi
				.spyOn(storage, "list")
				.mockRejectedValueOnce(new Error("offline"));

			await history.load();
			expect(history.getState().status).toBe("failed");

			failing.mockRestore();
			await history.load();
			expect(history.getState().status).toBe("ready");
		});
	});
});
