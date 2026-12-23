import mapValues from "lodash/mapValues";
import type { ElementRef } from "@/lib/canvas/types";
import type { AssetConnectorType, AssetResult } from "../connectors/types";
import { errorMessage } from "../errors";
import { createEmitter } from "../store/emitter";
import { generateForElement } from "./generate-for-element";
import {
	errorOf,
	failedOutcome,
	versionOf,
	GenerationStore,
	type ElementGeneration,
	type GenerationJob,
	type Version,
	versionFields,
	type SavedOutcomes,
} from "./element-generation";
import { planRun, type RunPlan } from "./plan-run";
import { generationInputs } from "./staleness";
import type { CommittedVersion } from "./versions";
import type { GenerationNode, Landing, NodeId } from "./graph";

type ConcurrencyLimits = Record<AssetConnectorType, number>;

/** Keeps our shared provider keys under their rate limits. */
const DEFAULT_CONCURRENCY_LIMITS: ConcurrencyLimits = {
	video: 3,
	image: 3,
	tts: 1,
	voice: 1,
	music: 1,
	sfx: 1,
	stt: 1,
};

type InFlight = {
	controller: AbortController;
	connectorType: AssetConnectorType;
};

export class GenerationQueue {
	private readonly store: GenerationStore;
	private queued: GenerationNode[] = [];
	private inFlight = new Map<string, InFlight>();
	private readonly limits: ConcurrencyLimits;
	private readonly committed = createEmitter<CommittedVersion>();

	constructor({
		limits,
		initialState,
	}: {
		limits?: Partial<ConcurrencyLimits>;
		initialState?: SavedOutcomes;
	} = {}) {
		this.limits = { ...DEFAULT_CONCURRENCY_LIMITS, ...limits };
		this.store = new GenerationStore(initialState);
	}

	onCommitted = this.committed.subscribe;

	subscribe = (listener: () => void) => this.store.subscribe(listener);
	getGeneration = (id: string): ElementGeneration => this.store.get(id);
	getJob = (id: string): GenerationJob | null => this.store.get(id).job;
	getVersion = (id: string): Version | null => versionOf(this.store.get(id));
	getResult = (id: string): AssetResult | null =>
		this.getVersion(id)?.result ?? null;
	getResultRevision = () => this.store.getResultRevision();
	getJobCount = () => this.store.getJobCount();
	getGeneratedCount = () => this.store.getGeneratedCount();
	isBusy = () => this.store.isBusy();
	outcomes = () => this.store.outcomes();

	enqueueGraph(roots: GenerationNode[]) {
		this.enqueuePlan(planRun(roots, this));
	}

	/** Runs `plan` as it was made, so results landing since cannot add to what was confirmed. */
	enqueuePlan(plan: RunPlan) {
		for (const id of plan.kept) this.pin(id);
		const nodes = plan.nodes.filter(({ id }) => this.getJob(id) === null);
		if (nodes.length === 0) return;
		for (const node of nodes) {
			this.store.enqueue(node.id);
			this.queued.push(node);
		}
		this.store.notify();
		this.processQueue();
	}

	/** Keeps the current result as it is, so no run regenerates it until it is asked for by name. */
	pin(id: NodeId): void {
		const { outcome } = this.getGeneration(id);
		if (outcome.state !== "ready")
			throw new Error("There is no result here to keep");
		this.store.setOutcome(id, { ...outcome, pinned: true });
		this.store.notify();
	}

	cancel(elementId: string) {
		if (this.getJob(elementId) === null) return;
		this.abortJob(elementId);
		this.store.dropJob(elementId);
		this.store.notify();
		this.processQueue();
	}

	replaceOutcomes(outcomes: SavedOutcomes) {
		this.cancelAll();
		this.store.replaceOutcomes(outcomes);
	}

	cancelAll() {
		for (const { controller } of this.inFlight.values()) controller.abort();
		this.inFlight.clear();
		this.queued = [];
		for (const id of this.store.ids()) {
			this.store.dropJob(id);
		}
		this.store.notify();
	}

	discard(elementId: string) {
		const hadJob = this.getJob(elementId) !== null;
		if (hadJob) this.abortJob(elementId);
		this.store.remove(elementId);
		this.store.notify();
		if (hadJob) this.processQueue();
	}

	duplicate(fromId: string, toId: string) {
		this.store.copy(fromId, toId);
		this.store.notify();
	}

	setError(elementId: string, message: string) {
		this.store.setOutcome(elementId, failedOutcome(message));
		this.store.notify();
	}

	/**
	 * Aborts any in-flight job first, which would otherwise land later and clobber
	 * this. Pass `pinned` for a result the user supplied rather than asked us to
	 * make, so drifting project state cannot let Generate All overwrite it.
	 */
	commitResult(
		node: GenerationNode,
		result: AssetResult,
		{ pinned = false }: { pinned?: boolean } = {},
	): void {
		this.abortJob(node.id);
		this.commit({
			elementId: node.id,
			elementType: node.request.elementType,
			connectorType: node.request.connectorType,
			inputs: generationInputs(node, this),
			result,
			pinned,
		});
		this.processQueue();
	}

	/** An edit keeps the inputs of the result it edits, so it goes stale with it. */
	reviseResult(
		{ id: elementId, type: elementType }: ElementRef,
		revise: (result: AssetResult) => AssetResult,
	): void {
		const version = this.getVersion(elementId);
		if (!version) throw new Error("There is nothing here to edit yet");
		if (this.getJob(elementId) !== null)
			throw new Error("This is still generating");
		this.commit({
			...versionFields(version),
			elementId,
			elementType,
			result: revise(version.result),
		});
	}

	restoreVersion(version: CommittedVersion): void {
		this.store.restore(version);
		this.store.notify();
	}

	private commit(version: CommittedVersion): void {
		this.store.commit(version);
		this.store.notify();
		this.committed.notify(version);
	}

	private land(id: NodeId, { on, revise }: Landing, result: AssetResult) {
		this.store.remove(id);
		this.reviseResult(on, (current) => revise(current, result));
	}

	private abortJob(id: string) {
		this.inFlight.get(id)?.controller.abort();
		this.inFlight.delete(id);
		this.queued = this.queued.filter((node) => node.id !== id);
	}

	queuedNode = (id: string): GenerationNode | undefined =>
		this.queued.find((node) => node.id === id);

	/** The dependencies holding `node` back, each with the label it was declared under. */
	blockingDependencies(node: GenerationNode): [string, GenerationNode][] {
		return Object.entries(node.dependsOn).filter(
			([, dep]) => this.getJob(dep.id) !== null || !this.getResult(dep.id),
		);
	}

	hasCapacity(connectorType: AssetConnectorType) {
		const generating = [...this.inFlight.values()].filter(
			(job) => job.connectorType === connectorType,
		).length;
		return generating < this.limits[connectorType];
	}

	private nextReady() {
		for (const node of this.queued) {
			const [blocker] = this.blockingDependencies(node);
			const runnable = !blocker && this.hasCapacity(node.request.connectorType);
			const releasable = blocker && this.getJob(blocker[1].id) === null;
			if (runnable || releasable) return { node, blocker };
		}
	}

	private processQueue() {
		for (let next = this.nextReady(); next; next = this.nextReady()) {
			const { node, blocker } = next;
			this.queued = this.queued.filter((candidate) => candidate !== node);
			if (blocker) this.release(node, blocker);
			else void this.runJob(node);
		}
	}

	private release(
		node: GenerationNode,
		[label, dep]: [string, GenerationNode],
	) {
		const cause = errorOf(this.store.get(dep.id));
		if (cause)
			this.store.settle(node.id, failedOutcome(`${label} failed: ${cause}`));
		else this.store.dropJob(node.id);
		this.store.notify();
	}

	private dependencyResults(node: GenerationNode): Record<string, AssetResult> {
		return mapValues(node.dependsOn, (dep, label) => {
			const result = this.getResult(dep.id);
			if (!result) throw new Error(`${label} has no result to generate from`);
			return result;
		});
	}

	/** A cancelled job settles into nothing: whoever aborted it already cleaned up. */
	private async runJob(node: GenerationNode) {
		const {
			id: elementId,
			request: { elementType, connectorType },
		} = node;
		const controller = new AbortController();
		const { signal } = controller;
		this.inFlight.set(elementId, { controller, connectorType });

		this.store.start(elementId);
		this.store.notify();

		try {
			const inputs = generationInputs(node, this);
			const result = await generateForElement(
				node,
				this.dependencyResults(node),
				signal,
			);
			if (signal.aborted) return;
			if (node.lands) return this.land(elementId, node.lands, result);
			this.commit({
				elementId,
				elementType,
				connectorType,
				inputs,
				result,
				pinned: false,
			});
		} catch (error) {
			if (signal.aborted) return;
			console.error(`Generation failed for element ${elementId}:`, error);
			this.store.settle(elementId, failedOutcome(errorMessage(error)));
			this.store.notify();
		} finally {
			if (!signal.aborted) {
				this.inFlight.delete(elementId);
				this.processQueue();
			}
		}
	}
}
