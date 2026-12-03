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

/** Generating an element, from the moment it is queued until it settles. Lives only as long as the tab. */
export type GenerationJob =
	| { state: "queued" }
	| { state: "generating"; startedAt: number };

export type ElementGeneration = { job: GenerationJob | null; outcome: Outcome };

const EMPTY: Outcome = { state: "empty" };

export const EMPTY_GENERATION: ElementGeneration = {
	job: null,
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
			{ job: null, outcome },
		]),
	);

/**
 * Per-element generation state, with a subscription for observers. Knows
 * nothing about scheduling: mutators leave notifying to the caller so a batch
 * of edits lands as one update.
 */
export class GenerationStore {
	private generations: Map<string, ElementGeneration>;
	private readonly emitter = createEmitter();
	private resultRevision = 0;

	constructor(initialState: SavedOutcomes = {}) {
		this.generations = idleGenerations(initialState);
	}

	replaceOutcomes(outcomes: SavedOutcomes) {
		this.generations = idleGenerations(outcomes);
		this.resultRevision++;
		this.notify();
	}

	subscribe = this.emitter.subscribe;

	notify = this.emitter.notify;

	get = (id: string): ElementGeneration =>
		this.generations.get(id) ?? EMPTY_GENERATION;

	getResultRevision = () => this.resultRevision;

	outcomes = (): SavedOutcomes =>
		Object.fromEntries(
			Array.from(this.generations, ([id, { outcome }]) => [id, outcome]),
		);

	ids = (): string[] => Array.from(this.generations.keys());

	isActive = (id: string): boolean => this.get(id).job !== null;

	isBusy = (): boolean => this.getActiveCount() > 0;

	private count = (
		predicate: (generation: ElementGeneration) => boolean,
	): number => Array.from(this.generations.values()).filter(predicate).length;

	getActiveCount = (): number => this.count(({ job }) => job !== null);

	getGeneratedCount = (): number =>
		this.count(({ job, outcome }) => job === null && outcome.state === "ready");

	private setJob(id: string, job: GenerationJob | null) {
		this.generations.set(id, { ...this.get(id), job });
	}

	/** Drops the failure being retried, so any failure it settles into is from this job. */
	enqueue(id: string) {
		const { outcome } = this.get(id);
		this.generations.set(id, {
			job: { state: "queued" },
			outcome: outcome.state === "failed" ? EMPTY : outcome,
		});
	}

	start(id: string) {
		this.setJob(id, { state: "generating", startedAt: Date.now() });
	}

	/** Replaces the outcome, leaving any job in flight. */
	setOutcome(id: string, outcome: Outcome) {
		const current = this.get(id);
		if (versionOf(current) !== versionIn(outcome)) this.resultRevision++;
		this.generations.set(id, { ...current, outcome });
	}

	settle(id: string, outcome: Outcome) {
		this.setJob(id, null);
		this.setOutcome(id, outcome);
	}

	remove(id: string) {
		if (versionOf(this.get(id))) this.resultRevision++;
		this.generations.delete(id);
	}

	/** Drops the job, keeping whatever the element already had. */
	dropJob(id: string) {
		if (this.get(id).outcome.state === "empty") this.generations.delete(id);
		else this.setJob(id, null);
	}

	copy(fromId: string, toId: string) {
		const { outcome } = this.get(fromId);
		this.setOutcome(toId, outcome.state === "ready" ? outcome : EMPTY);
	}

	commit(version: CommittedVersion) {
		this.settle(version.elementId, readyOutcome(version));
	}

	/** Makes `version` current again, leaving any job in flight. */
	restore(version: CommittedVersion) {
		this.setOutcome(version.elementId, readyOutcome(version));
	}
}
