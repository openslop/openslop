import { createEmitter } from "@/lib/store/emitter";
import { toastError } from "@/lib/toast-error";
import type { CommittedVersion, ElementVersion } from "./versions";
import { VersionLog } from "./versions";

export interface ElementVersionStorage {
	read(elementId: string): Promise<ElementVersion[]>;
	/** Resolves with the version as stored; storage alone decides its date. */
	write(version: CommittedVersion): Promise<ElementVersion>;
}

type Load =
	| { state: "loading"; done: Promise<void> }
	| { state: "ready" }
	| { state: "failed" };

export type ElementHistoryStatus = Load["state"];

export class ElementHistory {
	private readonly log = new VersionLog();
	private readonly emitter = createEmitter();
	private readonly loads = new Map<string, Load>();

	constructor(private readonly storage: ElementVersionStorage) {}

	subscribe = this.emitter.subscribe;

	get = (elementId: string): readonly ElementVersion[] =>
		this.log.get(elementId);

	status = (elementId: string): ElementHistoryStatus =>
		this.loads.get(elementId)?.state ?? "loading";

	load = (elementId: string): Promise<void> => {
		const current = this.loads.get(elementId);
		if (current?.state === "ready") return Promise.resolve();
		if (current?.state === "loading") return current.done;
		const done = this.storage
			.read(elementId)
			.then((stored) => {
				this.log.hydrate(elementId, stored);
				this.setLoad(elementId, { state: "ready" });
			})
			.catch((error: unknown) => {
				this.setLoad(elementId, { state: "failed" });
				throw error;
			});
		this.setLoad(elementId, { state: "loading", done });
		return done;
	};

	private setLoad(elementId: string, load: Load) {
		this.loads.set(elementId, load);
		this.emitter.notify();
	}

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
