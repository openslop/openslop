import type { ElementRef } from "@/lib/canvas/types";
import type { AssetConnectorType, AssetResult } from "../connectors/types";
import { errorMessage } from "../errors";
import { createEmitter } from "../store/emitter";
import {
	DEFAULT_CONCURRENCY_LIMITS,
	type ConcurrencyLimits,
} from "./concurrency";
import { generateForElement } from "./generate-for-element";
import {
	errorOf,
	failedOutcome,
	versionOf,
	GenerationStore,
	type ElementGeneration,
	type Version,
	versionFields,
	type SavedOutcomes,
} from "./element-generation";
import { generationInputs, needsGeneration } from "./staleness";
import type { CommittedVersion } from "./versions";
import {
	flattenGraph,
	type GenerationNode,
	type Landing,
	type NodeId,
} from "./graph";

type InFlight = {
	controller: AbortController;
	connectorType: AssetConnectorType;
};

/**
 * Runs generation nodes, at most `limits[connectorType]` of each media type at a
 * time and never before their dependencies have settled. All per-element state
 * lives in the generation store; the queue owns only what is in flight.
 */
export class GenerationQueue {
	private readonly generations: GenerationStore;
	private queued: GenerationNode[] = [];
	private inFlight = new Map<string, InFlight>();
	private readonly limits: ConcurrencyLimits;
	private readonly committed = createEmitter<CommittedVersion>();

	constructor({
		limits,
		outcomes,
	}: {
		limits?: Partial<ConcurrencyLimits>;
		outcomes?: SavedOutcomes;
	} = {}) {
		this.limits = { ...DEFAULT_CONCURRENCY_LIMITS, ...limits };
		this.generations = new GenerationStore(outcomes);
	}

	onCommitted = this.committed.subscribe;

	subscribe = (listener: () => void) => this.generations.subscribe(listener);
	getGeneration = (id: string): ElementGeneration => this.generations.get(id);
	getVersion = (id: string): Version | null =>
		versionOf(this.generations.get(id));
	getResult = (id: string): AssetResult | null =>
		this.getVersion(id)?.result ?? null;
	getResultRevision = () => this.generations.getResultRevision();
	getActiveCount = () => this.generations.getActiveCount();
	getGeneratedCount = () => this.generations.getGeneratedCount();
	isBusy = () => this.generations.isBusy();
	isActive = (id: string) => this.generations.isActive(id);
	outcomes = () => this.generations.outcomes();

	/** Roots are always queued: asking to generate something means regenerating it. */
	enqueueGraph(roots: GenerationNode[]) {
		const rootIds = new Set(roots.map((root) => root.id));
		let added = false;
		for (const node of flattenGraph(roots)) {
			if (this.generations.isActive(node.id)) continue;
			if (!rootIds.has(node.id) && !needsGeneration(node, this)) continue;
			this.generations.enqueue(node.id);
			this.queued.push(node);
			added = true;
		}
		if (added) {
			this.generations.notify();
			this.processQueue();
		}
	}

	cancel(elementId: string) {
		if (!this.generations.isActive(elementId)) return;
		this.abortJob(elementId);
		this.generations.dropJob(elementId);
		this.generations.notify();
		this.processQueue();
	}

	replaceOutcomes(outcomes: SavedOutcomes) {
		this.cancelAll();
		this.generations.replaceOutcomes(outcomes);
	}

	cancelAll() {
		for (const { controller } of this.inFlight.values()) controller.abort();
		this.inFlight.clear();
		this.queued = [];
		for (const id of this.generations.ids()) {
			this.generations.dropJob(id);
		}
		this.generations.notify();
	}

	discard(elementId: string) {
		const wasActive = this.generations.isActive(elementId);
		if (wasActive) this.abortJob(elementId);
		this.generations.remove(elementId);
		this.generations.notify();
		if (wasActive) this.processQueue();
	}

	duplicate(fromId: string, toId: string) {
		this.generations.copy(fromId, toId);
		this.generations.notify();
	}

	setError(elementId: string, message: string) {
		this.generations.setOutcome(elementId, failedOutcome(message));
		this.generations.notify();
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
		if (this.generations.isActive(elementId))
			throw new Error("This is still generating");
		this.commit({
			...versionFields(version),
			elementId,
			elementType,
			result: revise(version.result),
		});
	}

	restoreVersion(version: CommittedVersion): void {
		this.generations.restore(version);
		this.generations.notify();
	}

	private commit(version: CommittedVersion): void {
		this.generations.commit(version);
		this.generations.notify();
		this.committed.notify(version);
	}

	private land(id: NodeId, { on, revise }: Landing, result: AssetResult) {
		this.generations.remove(id);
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
			([, dep]) => this.generations.isActive(dep.id) || !this.getResult(dep.id),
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
			const releasable = blocker && !this.generations.isActive(blocker[1].id);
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
		const cause = errorOf(this.generations.get(dep.id));
		if (cause)
			this.generations.settle(
				node.id,
				failedOutcome(`${label} failed: ${cause}`),
			);
		else this.generations.dropJob(node.id);
		this.generations.notify();
	}

	private dependencyResults(node: GenerationNode): Record<string, AssetResult> {
		const entries = Object.entries(node.dependsOn).flatMap(([label, dep]) => {
			const result = this.getResult(dep.id);
			return result ? [[label, result] as const] : [];
		});
		return Object.fromEntries(entries);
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

		this.generations.start(elementId);
		this.generations.notify();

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
			this.generations.settle(elementId, failedOutcome(errorMessage(error)));
			this.generations.notify();
		} finally {
			if (!signal.aborted) {
				this.inFlight.delete(elementId);
				this.processQueue();
			}
		}
	}
}
