import keyBy from "lodash/keyBy";
import sortBy from "lodash/sortBy";
import { createEmitter } from "@/lib/store/emitter";
import { toastError } from "@/lib/toast-error";
import {
	versionKey,
	type CommittedVersion,
	type ElementVersion,
} from "./versions";

const NO_VERSIONS: readonly ElementVersion[] = [];

export interface ElementVersionStorage {
	read(elementId: string): Promise<ElementVersion[]>;
	/** Resolves with the version as stored; storage alone decides its date. */
	write(version: CommittedVersion): Promise<ElementVersion>;
}

export type ElementHistoryStatus = "loading" | "ready" | "failed";

export class ElementHistory {
	private readonly emitter = createEmitter();
	private readonly versions = new Map<string, readonly ElementVersion[]>();
	private readonly statuses = new Map<string, ElementHistoryStatus>();

	constructor(private readonly storage: ElementVersionStorage) {}

	subscribe = this.emitter.subscribe;

	get = (elementId: string): readonly ElementVersion[] =>
		this.versions.get(elementId) ?? NO_VERSIONS;

	status = (elementId: string): ElementHistoryStatus =>
		this.statuses.get(elementId) ?? "loading";

	load = (elementId: string): void => {
		const requested = this.statuses.get(elementId);
		if (requested && requested !== "failed") return;
		this.setStatus(elementId, "loading");
		this.storage
			.read(elementId)
			.then((stored) => {
				const merged = [...stored, ...this.get(elementId)];
				this.setVersions(elementId, sortBy(merged, "createdAt"));
				this.setStatus(elementId, "ready");
			})
			.catch((error: unknown) => {
				console.error("Failed to read element history", error);
				this.setStatus(elementId, "failed");
			});
	};

	private setVersions(elementId: string, versions: ElementVersion[]) {
		this.versions.set(elementId, Object.values(keyBy(versions, versionKey)));
	}

	private setStatus(elementId: string, status: ElementHistoryStatus) {
		this.statuses.set(elementId, status);
		this.emitter.notify();
	}

	record = async (committed: CommittedVersion): Promise<void> => {
		try {
			const version = await this.storage.write(committed);
			this.setVersions(version.elementId, [
				...this.get(version.elementId),
				version,
			]);
		} catch (error) {
			toastError(error, "Saving this version failed");
			return;
		}
		this.emitter.notify();
	};
}
