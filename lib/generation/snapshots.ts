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
	z.object({ state: z.literal("ready"), version: VersionSchema }),
	z.object({ state: z.literal("failed"), error: z.string() }),
]);

/** What the element's last generation left it with. Saved with the project. */
export type Outcome = z.infer<typeof OutcomeSchema>;

/** The `generation` column is untyped JSON; parse it once at the boundary. */
export const GenerationSnapshotSchema = z.record(z.string(), OutcomeSchema);

export type SavedOutcomes = z.infer<typeof GenerationSnapshotSchema>;

/** Whether a generation is in flight. Lives only as long as the tab. */
export type Job =
	| { status: "idle" }
	| { status: "queued" }
	| { status: "generating"; startedAt: number };

export type GenerationStatus = Job["status"];

export type ActiveJob = Exclude<Job, { status: "idle" }>;

/** An element runs two machines: a job on top of the outcome it settles into. */
export type ElementSnapshot = { job: Job; outcome: Outcome };

export const IDLE: Job = { status: "idle" };

const EMPTY: Outcome = { state: "empty" };

export const EMPTY_SNAPSHOT: ElementSnapshot = { job: IDLE, outcome: EMPTY };

const versionIn = (outcome: Outcome): Version | null =>
	outcome.state === "ready" ? outcome.version : null;

export const versionOf = ({ outcome }: ElementSnapshot): Version | null =>
	versionIn(outcome);

export const errorOf = ({ outcome }: ElementSnapshot): string | null =>
	outcome.state === "failed" ? outcome.error : null;

export const failedOutcome = (error: string): Outcome => ({
	state: "failed",
	error,
});

/** A generation is active from the moment it is queued until it settles. */
export const isGenerationActive = (job: Job): job is ActiveJob =>
	job.status !== "idle";

const readyOutcome = ({
	result,
	inputs,
	connectorType,
	pinned,
}: CommittedVersion): Outcome => ({
	state: "ready",
	version: { result, inputs, connectorType, pinned },
});

const idleSnapshots = (outcomes: SavedOutcomes) =>
	new Map(
		Object.entries(outcomes).map(([id, outcome]) => [
			id,
			{ job: IDLE, outcome },
		]),
	);

/**
 * Per-element generation state, with a subscription for observers. Knows
 * nothing about scheduling: mutators leave notifying to the caller so a batch
 * of edits lands as one update.
 */
export class SnapshotStore {
	private state: Map<string, ElementSnapshot>;
	private readonly emitter = createEmitter();
	private resultVersion = 0;

	constructor(initialState: SavedOutcomes = {}) {
		this.state = idleSnapshots(initialState);
	}

	replaceAll(outcomes: SavedOutcomes) {
		this.state = idleSnapshots(outcomes);
		this.resultVersion++;
		this.notify();
	}

	subscribe = this.emitter.subscribe;

	notify = this.emitter.notify;

	get = (id: string): ElementSnapshot => this.state.get(id) ?? EMPTY_SNAPSHOT;

	/** Bumps whenever any element's result changes, so observers can rederive. */
	getResultVersion = () => this.resultVersion;

	outcomes = (): SavedOutcomes =>
		Object.fromEntries(
			Array.from(this.state, ([id, { outcome }]) => [id, outcome]),
		);

	ids = (): string[] => Array.from(this.state.keys());

	isActive = (id: string): boolean => isGenerationActive(this.get(id).job);

	isBusy = (): boolean => this.getActiveCount() > 0;

	private count = (predicate: (snapshot: ElementSnapshot) => boolean): number =>
		Array.from(this.state.values()).filter(predicate).length;

	getActiveCount = (): number =>
		this.count(({ job }) => isGenerationActive(job));

	getGeneratedCount = (): number =>
		this.count(
			({ job, outcome }) =>
				!isGenerationActive(job) && outcome.state === "ready",
		);

	private setJob(id: string, job: Job) {
		this.state.set(id, { ...this.get(id), job });
	}

	/** Drops the failure being retried, so any failure it settles into is from this run. */
	enqueue(id: string) {
		const { outcome } = this.get(id);
		this.state.set(id, {
			job: { status: "queued" },
			outcome: outcome.state === "failed" ? EMPTY : outcome,
		});
	}

	start(id: string) {
		this.setJob(id, { status: "generating", startedAt: Date.now() });
	}

	/** Replaces the outcome, leaving any job in flight. */
	setOutcome(id: string, outcome: Outcome) {
		const current = this.get(id);
		if (versionOf(current) !== versionIn(outcome)) this.resultVersion++;
		this.state.set(id, { ...current, outcome });
	}

	settle(id: string, outcome: Outcome) {
		this.setJob(id, IDLE);
		this.setOutcome(id, outcome);
	}

	remove(id: string) {
		if (versionOf(this.get(id))) this.resultVersion++;
		this.state.delete(id);
	}

	/** Clears in-flight progress, keeping whatever the element already had. */
	resetToIdle(id: string) {
		if (this.get(id).outcome.state === "empty") this.state.delete(id);
		else this.setJob(id, IDLE);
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
