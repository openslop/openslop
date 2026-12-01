import pick from "lodash/pick";
import { z } from "zod";
import { createEmitter } from "@/lib/store/emitter";
import { ASSET_CONNECTOR_TYPES, AssetResultSchema } from "../connectors/types";
import { GenerationInputsSchema } from "./inputs";
import type { CommittedVersion } from "./versions";

const GenerationStatusSchema = z.enum(["idle", "queued", "generating"]);

export type GenerationStatus = z.infer<typeof GenerationStatusSchema>;

const ElementSnapshotSchema = z.object({
	status: GenerationStatusSchema,
	startedAt: z.number().nullable().default(null),
	result: AssetResultSchema.nullable(),
	error: z.string().nullable(),
	resultInputs: GenerationInputsSchema.nullable(),
	connectorType: z.enum(ASSET_CONNECTOR_TYPES).nullable(),
	/** The result is never regenerated, so Generate All and staleness leave it be. */
	pinned: z.boolean().default(false),
});

export type ElementSnapshot = z.infer<typeof ElementSnapshotSchema>;

/** The `generation` column is untyped JSON; parse it once at the boundary. */
export const GenerationSnapshotSchema = z.record(
	z.string(),
	ElementSnapshotSchema,
);

export const EMPTY_SNAPSHOT: ElementSnapshot = {
	status: "idle",
	startedAt: null,
	result: null,
	error: null,
	resultInputs: null,
	connectorType: null,
	pinned: false,
};

const settled = (state: Record<string, ElementSnapshot>) =>
	new Map(
		Object.entries(state).map(([id, snapshot]) => [
			id,
			{ ...snapshot, status: "idle" as const, startedAt: null },
		]),
	);

const RESULT_FIELDS = ["result", "resultInputs", "pinned"] as const;

/** The part of a snapshot the result version tracks. */
export type HeldResult = Pick<ElementSnapshot, (typeof RESULT_FIELDS)[number]>;

/** Media that Generate All leaves be, so it keeps its own length. */
export const holdsPinnedResult = ({ pinned, result }: HeldResult): boolean =>
	pinned && result !== null;

const versionPatch = ({
	result,
	inputs,
	connectorType,
	pinned,
}: CommittedVersion) => ({
	result,
	error: null,
	resultInputs: inputs,
	connectorType,
	pinned,
});

export type ActiveGenerationStatus = Exclude<GenerationStatus, "idle">;

/** A generation is active from the moment it is queued until it settles. */
export const isGenerationActive = (
	status: GenerationStatus,
): status is ActiveGenerationStatus => status !== "idle";

/**
 * Per-element generation state, with a subscription for observers. Knows
 * nothing about scheduling: mutators leave notifying to the caller so a batch
 * of edits lands as one update.
 */
export class SnapshotStore {
	private state: Map<string, ElementSnapshot>;
	private readonly emitter = createEmitter();
	private resultVersion = 0;

	constructor(initialState: Record<string, ElementSnapshot> = {}) {
		this.state = settled(initialState);
	}

	replaceAll(state: Record<string, ElementSnapshot>) {
		this.state = settled(state);
		this.resultVersion++;
		this.notify();
	}

	subscribe = this.emitter.subscribe;

	notify = this.emitter.notify;

	get = (id: string): ElementSnapshot => this.state.get(id) ?? EMPTY_SNAPSHOT;

	/** Bumps whenever any element's held result changes, so observers can rederive. */
	getResultVersion = () => this.resultVersion;

	all = (): Record<string, ElementSnapshot> => Object.fromEntries(this.state);

	ids = (): string[] => Array.from(this.state.keys());

	isActive = (id: string): boolean => isGenerationActive(this.get(id).status);

	isBusy = (): boolean => this.getActiveCount() > 0;

	private count = (predicate: (snapshot: ElementSnapshot) => boolean): number =>
		Array.from(this.state.values()).filter(predicate).length;

	getActiveCount = (): number =>
		this.count(({ status }) => isGenerationActive(status));

	getGeneratedCount = (): number =>
		this.count(({ status, result }) => status === "idle" && result != null);

	update(id: string, patch: Partial<ElementSnapshot>) {
		const current = this.get(id);
		if (
			RESULT_FIELDS.some((key) => key in patch && patch[key] !== current[key])
		)
			this.resultVersion++;
		this.state.set(id, { ...current, ...patch });
	}

	remove(id: string) {
		if (this.state.get(id)?.result) this.resultVersion++;
		this.state.delete(id);
	}

	/** Clears in-flight progress, keeping whatever the element already had. */
	resetToIdle(id: string) {
		const { result, error } = this.get(id);
		if (result || error) this.update(id, { status: "idle", startedAt: null });
		else this.state.delete(id);
	}

	copy(fromId: string, toId: string) {
		this.update(
			toId,
			pick(this.get(fromId), [...RESULT_FIELDS, "connectorType"]),
		);
	}

	commit(version: CommittedVersion): CommittedVersion {
		this.update(version.elementId, {
			status: "idle",
			startedAt: null,
			...versionPatch(version),
		});
		return version;
	}

	/** Holds `version` again, leaving whatever status the element is in. */
	restore(version: CommittedVersion) {
		this.update(version.elementId, versionPatch(version));
	}
}
