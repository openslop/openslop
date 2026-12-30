import { createEmitter } from "@/lib/store/emitter";
import type { Duplication } from "./queue";
import { toastError } from "@/lib/toast-error";
import type { CommittedVersion, ElementVersion } from "./versions";
import { VersionLog } from "./versions";

export interface ElementVersionStorage {
	read(elementId: string): Promise<ElementVersion[]>;
	/** Resolves with the version as stored; storage alone decides its date. */
	write(version: CommittedVersion): Promise<ElementVersion>;
	/** Stores every version of `fromId` under `toId` too, dated as the original's, and resolves with the copies. */
	copy(fromId: string, toId: string): Promise<ElementVersion[]>;
}

export type ElementHistoryStatus = "loading" | "ready" | "failed";

export class ElementHistory {
	private readonly log = new VersionLog();
	private readonly emitter = createEmitter();
	private readonly statuses = new Map<string, ElementHistoryStatus>();

	constructor(private readonly storage: ElementVersionStorage) {}

	subscribe = this.emitter.subscribe;

	get = (elementId: string): readonly ElementVersion[] =>
		this.log.get(elementId);

	status = (elementId: string): ElementHistoryStatus =>
		this.statuses.get(elementId) ?? "loading";

	load = (elementId: string): void => {
		const requested = this.statuses.get(elementId);
		if (requested && requested !== "failed") return;
		this.setStatus(elementId, "loading");
		this.storage
			.read(elementId)
			.then((stored) => {
				this.log.hydrate(elementId, stored);
				this.setStatus(elementId, "ready");
			})
			.catch((error: unknown) => {
				console.error("Failed to read element history", error);
				this.setStatus(elementId, "failed");
			});
	};

	private setStatus(elementId: string, status: ElementHistoryStatus) {
		this.statuses.set(elementId, status);
		this.emitter.notify();
	}

	/** Reads the copies from storage, so an original whose history never loaded still hands over all of it. */
	duplicate = async ({ fromId, toId }: Duplication): Promise<void> => {
		this.setStatus(toId, "loading");
		try {
			this.log.hydrate(toId, await this.storage.copy(fromId, toId));
		} catch (error) {
			toastError(error, "Copying this element's history failed");
			this.setStatus(toId, "failed");
			return;
		}
		this.setStatus(toId, "ready");
	};

	record = async (committed: CommittedVersion): Promise<void> => {
		try {
			this.log.record(await this.storage.write(committed));
		} catch (error) {
			toastError(error, "Saving this version failed");
			return;
		}
		this.emitter.notify();
	};
}
