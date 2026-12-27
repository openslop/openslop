import debounce from "lodash/debounce";
import isEqual from "lodash/isEqual";
import PQueue from "p-queue";
import { saveProject, type SaveProjectInput } from "./api";

export const AUTOSAVE_DEBOUNCE_MS = 2000;

interface AutosaverOptions {
	projectId: string;
	/** Read lazily, so serializing stays off the per-keystroke path. */
	read: () => SaveProjectInput;
	onSaved: (input: SaveProjectInput) => void;
	onError: (error: unknown) => void;
}

export interface Autosaver {
	/** Coalesce this change with any others into one debounced save. */
	schedule: () => void;
	/** Save whatever has not landed yet, a failed save included, right away. */
	flush: () => void;
	/** True once the current state has landed. */
	isSaved: () => boolean;
}

/**
 * Debounces edits into one save at a time. The queue keeps a slow save from
 * overlapping the next one, so the last scheduled state always lands last.
 *
 * What it first reads counts as saved, and a save whose payload matches the
 * last one is dropped, so an untouched project never saves itself on open or
 * reports "Saved" for an echo of what it loaded.
 */
export function createAutosaver({
	projectId,
	read,
	onSaved,
	onError,
}: AutosaverOptions): Autosaver {
	const queue = new PQueue({ concurrency: 1 });
	let lastSaved = read();

	const persist = async (input: SaveProjectInput) => {
		if (isEqual(input, lastSaved)) return;
		try {
			await saveProject(projectId, input);
			lastSaved = input;
			onSaved(input);
		} catch (error) {
			console.error("Autosave failed", error);
			onError(error);
		}
	};

	/**
	 * Reads the payload as the debounce fires, not as the save runs, so a save
	 * queued behind a slow one still writes the state it was scheduled for.
	 */
	const schedule = debounce(() => {
		const input = read();
		queue.clear();
		void queue.add(() => persist(input));
	}, AUTOSAVE_DEBOUNCE_MS);

	const flush = () => {
		schedule();
		schedule.flush();
	};

	return {
		schedule,
		flush,
		isSaved: () => isEqual(read(), lastSaved),
	};
}
