import pick from "lodash/pick";
import { z } from "zod";
import { createEmitter } from "@/lib/store/emitter";
import { ASSET_CONNECTOR_TYPES, AssetResultSchema } from "../connectors/types";
import { GenerationInputsSchema } from "./inputs";
import type { CommittedVersion } from "./versions";

const AttemptSchema = z.object({
	id: z.string().default(() => crypto.randomUUID()),
	inputs: GenerationInputsSchema,
	connectorType: z.enum(ASSET_CONNECTOR_TYPES),
});

const ReadyVersionSchema = AttemptSchema.extend({
	state: z.literal("ready"),
	result: AssetResultSchema,
	/** The result is never regenerated, so Generate All and staleness leave it be. */
	pinned: z.boolean(),
});

const FailedVersionSchema = AttemptSchema.extend({
	state: z.literal("failed"),
	error: z.string(),
});

export type ReadyVersion = z.infer<typeof ReadyVersionSchema>;

export type FailedVersion = z.infer<typeof FailedVersionSchema>;

export type Version = ReadyVersion | FailedVersion;

const OutcomeSchema = z.discriminatedUnion("state", [
	z.object({ state: z.literal("empty") }),
	ReadyVersionSchema,
	FailedVersionSchema,
]);

export type Outcome = z.infer<typeof OutcomeSchema>;

export const SavedOutcomesSchema = z.record(z.string(), OutcomeSchema);

export type SavedOutcomes = z.infer<typeof SavedOutcomesSchema>;

/** Never saved: lives only as long as the tab. */
export type GenerationJob =
	| { state: "queued" }
	| { state: "generating"; startedAt: number };

export type ElementGeneration = { job: GenerationJob | null; outcome: Outcome };

const EMPTY: Outcome = { state: "empty" };

export const EMPTY_GENERATION: ElementGeneration = {
	job: null,
	outcome: EMPTY,
};

const readyIn = (outcome: Outcome): ReadyVersion | null =>
	outcome.state === "ready" ? outcome : null;

export const readyVersionOf = ({
	outcome,
}: ElementGeneration): ReadyVersion | null => readyIn(outcome);

export const errorOf = ({ outcome }: ElementGeneration): string | null =>
	outcome.state === "failed" ? outcome.error : null;

const VERSION_FIELDS = {
	ready: ReadyVersionSchema.keyof().options,
	failed: FailedVersionSchema.keyof().options,
};

/** Strips what a version travels with, such as its element or its date. */
const versionFields = (version: Version): Version =>
	version.state === "ready"
		? pick(version, VERSION_FIELDS.ready)
		: pick(version, VERSION_FIELDS.failed);

const idleGenerations = (outcomes: SavedOutcomes) =>
	new Map(
		Object.entries(outcomes).map(([id, outcome]) => [
			id,
			{ job: null, outcome },
		]),
	);

/** Mutators leave notifying to the caller, so a batch of edits lands as one update. */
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

	isBusy = (): boolean => this.getJobCount() > 0;

	private count = (
		predicate: (generation: ElementGeneration) => boolean,
	): number => Array.from(this.generations.values()).filter(predicate).length;

	getJobCount = (): number => this.count(({ job }) => job !== null);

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
		if (readyVersionOf(current) !== readyIn(outcome)) this.resultRevision++;
		this.generations.set(id, { ...current, outcome });
	}

	settle(id: string, outcome: Outcome) {
		this.setJob(id, null);
		this.setOutcome(id, outcome);
	}

	remove(id: string) {
		if (readyVersionOf(this.get(id))) this.resultRevision++;
		this.generations.delete(id);
	}

	dropJob(id: string) {
		if (this.get(id).outcome.state === "empty") this.generations.delete(id);
		else this.setJob(id, null);
	}

	/** The copy is its own version, so editing it leaves the original's history alone. */
	copy(fromId: string, toId: string) {
		const { outcome } = this.get(fromId);
		this.setOutcome(
			toId,
			outcome.state === "ready"
				? { ...outcome, id: crypto.randomUUID() }
				: EMPTY,
		);
	}

	commit(version: CommittedVersion) {
		this.settle(version.elementId, versionFields(version));
	}

	/** Makes `version` current again, leaving any job in flight. */
	restore(version: CommittedVersion) {
		this.setOutcome(version.elementId, versionFields(version));
	}
}
