import pick from "lodash/pick";
import { z } from "zod";
import { createEmitter } from "@/lib/store/emitter";
import { ASSET_CONNECTOR_TYPES, AssetResultSchema } from "../connectors/types";
import { GenerationInputsSchema } from "./inputs";
import type { CommittedVersion } from "./versions";

const VersionSchema = z.object({
	result: AssetResultSchema,
	inputs: GenerationInputsSchema,
	connectorType: z.enum(ASSET_CONNECTOR_TYPES),
	/** The result is never regenerated, so Generate All and staleness leave it be. */
	pinned: z.boolean(),
});

/** A result together with the inputs and connector that made it. */
export type Version = z.infer<typeof VersionSchema>;

const OutcomeSchema = z.discriminatedUnion("state", [
	z.object({ state: z.literal("empty") }),
	VersionSchema.extend({ state: z.literal("ready") }),
	z.object({ state: z.literal("failed"), error: z.string() }),
]);

/** What the element's last generation left it with. Saved with the project. */
export type Outcome = z.infer<typeof OutcomeSchema>;

/** The `generation` column is untyped JSON; parse it once at the boundary. */
export const SavedOutcomesSchema = z.record(z.string(), OutcomeSchema);

export type SavedOutcomes = z.infer<typeof SavedOutcomesSchema>;

/** Whether a job is in flight for the element. Lives only as long as the tab. */
export type GenerationStatus =
	| { state: "idle" }
	| { state: "queued" }
	| { state: "generating"; startedAt: number };

export type ActiveStatus = Exclude<GenerationStatus, { state: "idle" }>;

/** An element runs two machines: a status on top of the outcome it settles into. */
export type ElementGeneration = { status: GenerationStatus; outcome: Outcome };

export const IDLE: GenerationStatus = { state: "idle" };

const EMPTY: Outcome = { state: "empty" };

export const EMPTY_GENERATION: ElementGeneration = {
	status: IDLE,
	outcome: EMPTY,
};

const versionIn = (outcome: Outcome): Version | null =>
	outcome.state === "ready" ? outcome : null;

export const versionOf = ({ outcome }: ElementGeneration): Version | null =>
	versionIn(outcome);

export const errorOf = ({ outcome }: ElementGeneration): string | null =>
	outcome.state === "failed" ? outcome.error : null;

export const failedOutcome = (error: string): Outcome => ({
	state: "failed",
	error,
});

/** A generation is active from the moment it is queued until it settles. */
export const isGenerationActive = (
	status: GenerationStatus,
): status is ActiveStatus => status.state !== "idle";

/** Strips what a version travels with, such as an outcome's state or its element. */
export const versionFields = (version: Version): Version =>
	pick(version, VersionSchema.keyof().options);

const readyOutcome = (version: CommittedVersion): Outcome => ({
	state: "ready",
	...versionFields(version),
});

const idleGenerations = (outcomes: SavedOutcomes) =>
	new Map(
		Object.entries(outcomes).map(([id, outcome]) => [
			id,
			{ status: IDLE, outcome },
		]),
	);

/**
 * Per-element generation state, with a subscription for observers. Knows
 * nothing about scheduling: mutators leave notifying to the caller so a batch
 * of edits lands as one update.
 */
export class GenerationStore {
	private state: Map<string, ElementGeneration>;
	private readonly emitter = createEmitter();
	private resultChangeCount = 0;

	constructor(initialState: SavedOutcomes = {}) {
		this.state = idleGenerations(initialState);
	}

	replaceAll(outcomes: SavedOutcomes) {
		this.state = idleGenerations(outcomes);
		this.resultChangeCount++;
		this.notify();
	}

	subscribe = this.emitter.subscribe;

	notify = this.emitter.notify;

	get = (id: string): ElementGeneration =>
		this.state.get(id) ?? EMPTY_GENERATION;

	/** Bumps whenever any element's result changes, so observers can rederive. */
	getResultChangeCount = () => this.resultChangeCount;

	outcomes = (): SavedOutcomes =>
		Object.fromEntries(
			Array.from(this.state, ([id, { outcome }]) => [id, outcome]),
		);

	ids = (): string[] => Array.from(this.state.keys());

	isActive = (id: string): boolean => isGenerationActive(this.get(id).status);

	isBusy = (): boolean => this.getActiveCount() > 0;

	private count = (
		predicate: (generation: ElementGeneration) => boolean,
	): number => Array.from(this.state.values()).filter(predicate).length;

	getActiveCount = (): number =>
		this.count(({ status }) => isGenerationActive(status));

	getGeneratedCount = (): number =>
		this.count(
			({ status, outcome }) =>
				!isGenerationActive(status) && outcome.state === "ready",
		);

	private setStatus(id: string, status: GenerationStatus) {
		this.state.set(id, { ...this.get(id), status });
	}

	/** Drops the failure being retried, so any failure it settles into is from this run. */
	enqueue(id: string) {
		const { outcome } = this.get(id);
		this.state.set(id, {
			status: { state: "queued" },
			outcome: outcome.state === "failed" ? EMPTY : outcome,
		});
	}

	start(id: string) {
		this.setStatus(id, { state: "generating", startedAt: Date.now() });
	}

	/** Replaces the outcome, leaving any job in flight. */
	setOutcome(id: string, outcome: Outcome) {
		const current = this.get(id);
		if (versionOf(current) !== versionIn(outcome)) this.resultChangeCount++;
		this.state.set(id, { ...current, outcome });
	}

	settle(id: string, outcome: Outcome) {
		this.setStatus(id, IDLE);
		this.setOutcome(id, outcome);
	}

	remove(id: string) {
		if (versionOf(this.get(id))) this.resultChangeCount++;
		this.state.delete(id);
	}

	/** Clears in-flight progress, keeping whatever the element already had. */
	resetToIdle(id: string) {
		if (this.get(id).outcome.state === "empty") this.state.delete(id);
		else this.setStatus(id, IDLE);
	}

	copy(fromId: string, toId: string) {
		const { outcome } = this.get(fromId);
		this.setOutcome(toId, outcome.state === "ready" ? outcome : EMPTY);
	}

	commit(version: CommittedVersion): CommittedVersion {
		this.settle(version.elementId, readyOutcome(version));
		return version;
	}

	/** Makes `version` current again, leaving any job in flight. */
	restore(version: CommittedVersion) {
		this.setOutcome(version.elementId, readyOutcome(version));
	}
}
