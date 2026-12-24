import PQueue from "p-queue";
import { createEmitter } from "@/lib/store/emitter";
import type { SaveProjectInput } from "./api";
import type { Autosaver } from "./autosave";
import type { ProjectDocument } from "./project-document";
import type { SavedProject } from "./saved-project";

export type CanvasVersion = {
	id: string;
	updatedAt: string;
};

export type CanvasHistoryState = {
	versions: readonly CanvasVersion[];
	status: "loading" | "ready" | "failed";
	previewId: string | null;
};

export interface CanvasVersionStorage {
	list(): Promise<CanvasVersion[]>;
	read(id: string): Promise<SavedProject>;
	create(content: SavedProject): Promise<CanvasVersion>;
	update(id: string, content: SavedProject): Promise<CanvasVersion>;
}

/**
 * How long a version keeps absorbing saves. Past it the next save starts a new
 * version, so the list reads as checkpoints rather than as keystrokes.
 */
export const FOLD_WINDOW_MS = 10 * 60_000;

/**
 * Only the newest version is ever open for folding, and the window closes
 * whenever the document stops being a continuation of it (an idle gap, a
 * reload, a restore), so a save either continues a version or begins one and
 * never has to choose.
 */
export class CanvasHistory {
	private state: CanvasHistoryState = {
		versions: [],
		status: "loading",
		previewId: null,
	};
	/** The version still absorbing saves, and when it stops taking them. */
	private open: { id: string; until: number } | null = null;
	/** What the canvas returns to, held for as long as a preview lasts. */
	private stash: SaveProjectInput | null = null;
	/** One write at a time, so each save sees the version the last one opened. */
	private readonly writes = new PQueue({ concurrency: 1 });
	private readonly emitter = createEmitter();

	constructor(
		private readonly storage: CanvasVersionStorage,
		private readonly document: ProjectDocument,
		private readonly autosaver: Pick<Autosaver, "schedule" | "flush">,
	) {}

	subscribe = this.emitter.subscribe;

	getState = (): CanvasHistoryState => this.state;

	/** The project to save, which a preview never changes. */
	latest = (): SaveProjectInput => this.stash ?? this.document.read();

	private setState(patch: Partial<CanvasHistoryState>) {
		this.state = { ...this.state, ...patch };
		this.emitter.notify();
	}

	load = async (): Promise<void> => {
		if (this.state.status === "ready") return;
		this.setState({ status: "loading" });
		try {
			this.setState({ versions: await this.storage.list(), status: "ready" });
		} catch (error) {
			console.error("Failed to read canvas history", error);
			this.setState({ status: "failed" });
		}
	};

	record = (content: SavedProject): Promise<void> =>
		this.writes.add(() => this.write(content));

	private async write(content: SavedProject) {
		const version =
			this.open && Date.now() < this.open.until
				? await this.storage.update(this.open.id, content)
				: await this.storage.create(content);
		this.open = { id: version.id, until: Date.now() + FOLD_WINDOW_MS };
		this.setState({
			versions: [
				version,
				...this.state.versions.filter((entry) => entry.id !== version.id),
			],
		});
	}

	preview = async (id: string): Promise<void> => {
		if (this.state.previewId === id) return;
		const content = await this.storage.read(id);
		if (!this.stash) {
			this.stash = this.latest();
			this.autosaver.flush();
		}
		this.document.write(content);
		this.setState({ previewId: id });
	};

	backToLatest = (): void => {
		if (this.stash) this.document.write(this.stash);
		this.endPreview();
	};

	/** Adopts what is on screen, edits made during the preview included. */
	restore = (): void => {
		void this.writes.add(() => {
			this.open = null;
		});
		this.endPreview();
	};

	private endPreview() {
		this.stash = null;
		this.autosaver.schedule();
		this.setState({ previewId: null });
	}
}
