import {
	describe,
	expect,
	it,
	vi,
	beforeEach,
	afterEach,
	type Mock,
} from "vitest";
import { pickThumbnailUrl } from "@/lib/project/thumbnail";
import { AssetBundle, type BundleResponse } from "@/lib/api/asset-bundle";
import type { AssetResult } from "@/lib/connectors/types";
import type { ElementJob } from "../job-landing";
import type { generateForElement } from "../generate-for-element";
import { GenerationQueue } from "../queue";
import {
	EMPTY_GENERATION,
	errorOf,
	failedOutcome,
	versionOf,
} from "../element-generation";
import { isNodeStale } from "../staleness";
import type { CommittedVersion } from "../versions";
import { inputsFor, imageNode } from "./_graph";
import { readyOutcome, readyGeneration, generationOf } from "./_generations";
import { toCaption } from "@/lib/captions/word-captions";

let generateMock: Mock<typeof generateForElement>;
const pending = () => new Promise<AssetResult>(() => {});

vi.mock("../generate-for-element", () => ({
	generateForElement: (...args: Parameters<typeof generateForElement>) =>
		generateMock(...args),
}));

const pollJobMock = vi.fn();
let settleJob: (output: { bundle: BundleResponse; costUsd: number }) => void;
vi.mock("@/lib/gateway/http", () => ({
	pollJob: (...args: unknown[]) => pollJobMock(...args),
	awaitOutput: async (poll: () => Promise<unknown>) => {
		await poll();
		return new Promise((resolve) => {
			settleJob = resolve;
		});
	},
}));

let generationQueue: GenerationQueue;
let committed: Mock<(version: CommittedVersion) => void> = vi.fn();

describe("GenerationQueue", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		generateMock = vi.fn<typeof generateForElement>();
		committed = vi.fn();
		generationQueue = new GenerationQueue({ limits: { image: 3 } });
		generationQueue.onCommitted(committed);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe("subscribe", () => {
		it("calls listener on enqueue and returns unsubscribe fn", () => {
			const listener = vi.fn();
			const unsubscribe = generationQueue.subscribe(listener);

			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("sub-1")]);
			expect(listener).toHaveBeenCalled();

			const callCount = listener.mock.calls.length;
			unsubscribe();
			generationQueue.enqueueGraph([imageNode("sub-2")]);
			expect(listener).toHaveBeenCalledTimes(callCount);
		});
	});

	describe("enqueue", () => {
		it("starts generating an element under the concurrency limit", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("e1")]);

			const generation = generationQueue.getGeneration("e1");
			expect(generation.job?.state).toBe("generating");
		});

		it("queues an element at the concurrency limit", () => {
			generateMock.mockReturnValue(pending());

			generationQueue.enqueueGraph([
				imageNode("b1"),
				imageNode("b2"),
				imageNode("b3"),
			]);
			generationQueue.enqueueGraph([imageNode("b4")]);

			expect(generationQueue.getJob("b1")?.state).toBe("generating");
			expect(generationQueue.getJob("b2")?.state).toBe("generating");
			expect(generationQueue.getJob("b3")?.state).toBe("generating");
			expect(generationQueue.getJob("b4")?.state).toBe("queued");
		});

		it("limits each connector type independently", () => {
			generateMock.mockReturnValue(pending());
			const queue = new GenerationQueue({ limits: { image: 1, tts: 2 } });

			queue.enqueueGraph([
				imageNode("i1"),
				imageNode("i2"),
				imageNode("t1", [], { connectorType: "tts" }),
				imageNode("t2", [], { connectorType: "tts" }),
			]);

			expect(queue.getJob("i1")?.state).toBe("generating");
			expect(queue.getJob("i2")?.state).toBe("queued");
			expect(queue.getJob("t1")?.state).toBe("generating");
			expect(queue.getJob("t2")?.state).toBe("generating");

			queue.cancelAll();
		});

		it("does not re-enqueue an element already in the queue", () => {
			generateMock.mockReturnValue(pending());
			const listener = vi.fn();
			generationQueue.subscribe(listener);

			generationQueue.enqueueGraph([imageNode("dup1")]);
			const firstCount = listener.mock.calls.length;

			generationQueue.enqueueGraph([imageNode("dup1")]);
			expect(listener).toHaveBeenCalledTimes(firstCount);
		});
	});

	describe("successful generation", () => {
		it("stores the result and drops the job on success", async () => {
			const result = {
				imageUrl: "https://example.com/image.png",
				durationSec: 0,
			};
			generateMock.mockResolvedValue(result);

			generationQueue.enqueueGraph([imageNode("ok1")]);
			await vi.runAllTimersAsync();

			expect(generationQueue.getGeneration("ok1")).toMatchObject({
				job: null,
				outcome: { state: "ready", result },
			});
		});

		it("ties the job to its element and the inputs it is made from", async () => {
			generateMock.mockReturnValue(pending());

			generationQueue.enqueueGraph([imageNode("ok2")]);
			await vi.advanceTimersByTimeAsync(0);

			expect(generateMock.mock.calls[0]?.[2]?.element).toEqual({
				id: "ok2",
				type: "image",
				inputs: inputsFor("ok2"),
			});
		});
	});

	describe("failed generation", () => {
		it("stores error message on failure", async () => {
			generateMock.mockRejectedValue(new Error("generation failed"));

			generationQueue.enqueueGraph([imageNode("err1")]);
			await vi.runAllTimersAsync();

			expect(generationQueue.getGeneration("err1")).toEqual(
				generationOf(failedOutcome("generation failed")),
			);
		});

		it("converts non-Error throws to string", async () => {
			generateMock.mockRejectedValue("string error");

			generationQueue.enqueueGraph([imageNode("err2")]);
			await vi.runAllTimersAsync();

			expect(errorOf(generationQueue.getGeneration("err2"))).toBe(
				"string error",
			);
		});

		it("notifies subscribers when a job fails", async () => {
			generateMock.mockRejectedValue(new Error("boom"));
			generationQueue.enqueueGraph([imageNode("err3")]);
			const listener = vi.fn();
			generationQueue.subscribe(listener);

			await vi.runAllTimersAsync();

			expect(listener).toHaveBeenCalled();
			expect(errorOf(generationQueue.getGeneration("err3"))).toBe("boom");
		});
	});

	describe("cancel", () => {
		it("cancels a generating job and drops it", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("c1")]);
			expect(generationQueue.getJob("c1")?.state).toBe("generating");

			generationQueue.cancel("c1");
			expect(generationQueue.getGeneration("c1")).toEqual(EMPTY_GENERATION);
		});

		it("preserves previous result after cancellation", async () => {
			const result = {
				imageUrl: "https://example.com/prev.png",
				durationSec: 0,
			};
			generateMock.mockResolvedValue(result);
			generationQueue.enqueueGraph([imageNode("c2")]);
			await vi.runAllTimersAsync();
			expect(generationQueue.getResult("c2")).toEqual(result);

			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("c2")]);
			generationQueue.cancel("c2");

			const generation = generationQueue.getGeneration("c2");
			expect(generation.job).toBeNull();
			expect(versionOf(generation)?.result).toEqual(result);
		});

		it("is a no-op for elements not in the queue", () => {
			const listener = vi.fn();
			generationQueue.subscribe(listener);
			generationQueue.cancel("nonexistent");
			expect(listener).not.toHaveBeenCalled();
		});

		it("aborts the signal handed to the job so its poll stops", async () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("c3")]);
			await vi.advanceTimersByTimeAsync(0);
			const signal = generateMock.mock.calls[0]?.[2]?.signal;
			expect(signal?.aborted).toBe(false);

			generationQueue.cancel("c3");
			expect(signal?.aborted).toBe(true);
		});

		it("promotes queued jobs when a generating job is cancelled", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([
				imageNode("p1"),
				imageNode("p2"),
				imageNode("p3"),
				imageNode("p4"),
			]);
			expect(generationQueue.getJob("p4")?.state).toBe("queued");

			generationQueue.cancel("p1");
			expect(generationQueue.getJob("p4")?.state).toBe("generating");
		});
	});

	describe("cancelAll", () => {
		it("cancels all jobs and clears the queue", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([
				imageNode("a1"),
				imageNode("a2"),
				imageNode("a3"),
				imageNode("a4"),
			]);

			generationQueue.cancelAll();

			expect(generationQueue.getJob("a1")).toBeNull();
			expect(generationQueue.getJob("a2")).toBeNull();
			expect(generationQueue.getJob("a3")).toBeNull();
			expect(generationQueue.getJob("a4")).toBeNull();
		});

		it("aborts every in-flight job's signal", async () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("a5"), imageNode("a6")]);
			await vi.advanceTimersByTimeAsync(0);
			const signals = generateMock.mock.calls.map((call) => call[2]?.signal);
			expect(signals).toHaveLength(2);

			generationQueue.cancelAll();
			expect(signals.every((signal) => signal?.aborted)).toBe(true);
		});
	});

	describe("discard", () => {
		it("removes element state entirely", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("d1")]);

			generationQueue.discard("d1");
			expect(generationQueue.getGeneration("d1")).toEqual(EMPTY_GENERATION);
		});

		it("promotes queued jobs when discarding a generating element", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([
				imageNode("d2"),
				imageNode("d3"),
				imageNode("d4"),
				imageNode("d5"),
			]);
			expect(generationQueue.getJob("d5")?.state).toBe("queued");

			generationQueue.discard("d2");
			expect(generationQueue.getJob("d5")?.state).toBe("generating");

			generationQueue.discard("d3");
			generationQueue.discard("d4");
			generationQueue.discard("d5");
		});
	});

	describe("duplicate", () => {
		it("hands the copy the source's result, current against its dependencies", async () => {
			const still = imageNode("still");
			generateMock.mockImplementation(({ id }) =>
				Promise.resolve({ imageUrl: `${id}.png`, durationSec: 0 }),
			);
			generationQueue.enqueueGraph([imageNode("d1", [still])]);
			await vi.runAllTimersAsync();

			generationQueue.duplicate("d1", "d2");

			expect(generationQueue.getGeneration("d2")).toEqual(
				generationQueue.getGeneration("d1"),
			);
			expect(
				isNodeStale(
					imageNode("d2", [still], { prompt: "d1" }),
					generationQueue,
				),
			).toBe(false);
		});

		it("keeps an upload pinned on the copy", () => {
			generationQueue.commitResult(
				imageNode("d3"),
				{ imageUrl: "up.png", durationSec: 0 },
				{ pinned: true },
			);

			generationQueue.duplicate("d3", "d4");

			expect(versionOf(generationQueue.getGeneration("d4"))?.pinned).toBe(true);
		});

		it("lands the copy of an in-flight element idle", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("d5")]);

			generationQueue.duplicate("d5", "d6");

			expect(generationQueue.getJob("d6")).toBeNull();
			expect(generationQueue.getJobCount()).toBe(1);
		});
	});

	describe("setError", () => {
		it("sets an error on an element", () => {
			generationQueue.setError("se1", "something went wrong");
			expect(generationQueue.getGeneration("se1").outcome).toEqual(
				failedOutcome("something went wrong"),
			);
		});
	});

	describe("commitResult", () => {
		it("keeps the result with its inputs and connector type, idle", () => {
			const result = {
				imageUrl: "https://example.com/upload.png",
				durationSec: 0,
			};
			const node = imageNode("sm1", [], inputsFor());
			generationQueue.commitResult(node, result);

			expect(generationQueue.getGeneration("sm1")).toEqual(
				readyGeneration(result),
			);
		});

		it("makes an uploaded-only image project's thumbnail resolve via pickThumbnailUrl", () => {
			generationQueue.commitResult(imageNode("scene-1", [], inputsFor("")), {
				imageUrl: "https://example.com/upload.png",
				durationSec: 0,
			});

			const thumbnail = pickThumbnailUrl(
				[
					{
						id: "scene-1",
						type: "image",
						children: [{ id: "scene-1-t", text: "" }],
					},
				],
				generationQueue,
			);
			expect(thumbnail).toBe("https://example.com/upload.png");
		});

		it("overwrites an existing generated result", async () => {
			const generated = {
				imageUrl: "https://example.com/generated.png",
				durationSec: 0,
			};
			generateMock.mockResolvedValue(generated);
			const inputs = inputsFor();
			generationQueue.enqueueGraph([imageNode("sm2", [], inputs)]);
			await vi.runAllTimersAsync();
			expect(generationQueue.getResult("sm2")).toEqual(generated);

			const uploaded = {
				imageUrl: "https://example.com/upload.png",
				durationSec: 0,
			};
			generationQueue.commitResult(imageNode("sm2"), uploaded);
			expect(generationQueue.getResult("sm2")).toEqual(uploaded);
		});

		it("overwrites an existing error", () => {
			generationQueue.setError("sm3", "something went wrong");
			expect(errorOf(generationQueue.getGeneration("sm3"))).toBe(
				"something went wrong",
			);

			const uploaded = {
				imageUrl: "https://example.com/upload.png",
				durationSec: 0,
			};
			generationQueue.commitResult(imageNode("sm3"), uploaded);
			expect(errorOf(generationQueue.getGeneration("sm3"))).toBeNull();
			expect(generationQueue.getResult("sm3")).toEqual(uploaded);
		});

		it("notifies subscribers", () => {
			const listener = vi.fn();
			generationQueue.subscribe(listener);
			generationQueue.commitResult(imageNode("sm5"), {
				imageUrl: "https://example.com/upload.png",
				durationSec: 0,
			});
			expect(listener).toHaveBeenCalled();
		});

		it("does not let a cancelled in-flight job clobber a result committed after it", async () => {
			const generated = Promise.withResolvers<AssetResult>();
			generateMock.mockReturnValue(generated.promise);
			const inputs = inputsFor();
			generationQueue.enqueueGraph([imageNode("sm6", [], inputs)]);
			expect(generationQueue.getJob("sm6")?.state).toBe("generating");

			const uploaded = {
				imageUrl: "https://example.com/upload.png",
				durationSec: 0,
			};
			generationQueue.commitResult(imageNode("sm6", [], inputs), uploaded);
			expect(generationQueue.getResult("sm6")).toEqual(uploaded);

			generated.resolve({
				imageUrl: "https://example.com/generated.png",
				durationSec: 0,
			});
			await vi.runAllTimersAsync();
			expect(generationQueue.getResult("sm6")).toEqual(uploaded);
		});
	});

	describe("reviseResult", () => {
		const spoken = {
			audioUrl: "https://example.com/line.wav",
			durationSec: 1,
			textTimestamps: [toCaption("hi", 0, 1)],
		};
		const edited = {
			...spoken,
			textTimestamps: [toCaption("hey", 0, 1)],
		};

		it("swaps in the edit under the inputs the result was made from, so it is no fresher than it", async () => {
			generateMock.mockResolvedValue(spoken);
			const made = inputsFor("hi");
			generationQueue.enqueueGraph([imageNode("rv1", [], made)]);
			await vi.runAllTimersAsync();

			generationQueue.reviseResult({ id: "rv1", type: "speech" }, () => edited);

			expect(versionOf(generationQueue.getGeneration("rv1"))).toMatchObject({
				result: edited,
				inputs: made,
				pinned: false,
			});
			expect(isNodeStale(imageNode("rv1", [], made), generationQueue)).toBe(
				false,
			);
			expect(committed).toHaveBeenLastCalledWith(
				expect.objectContaining({
					elementId: "rv1",
					result: edited,
					inputs: made,
				}),
			);
		});

		it("refuses an element while a job would land over the edit", async () => {
			generateMock.mockResolvedValue(spoken);
			generationQueue.enqueueGraph([imageNode("rv3", [], inputsFor("hi"))]);
			await vi.runAllTimersAsync();
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("rv3", [], inputsFor("hi"))]);

			expect(() =>
				generationQueue.reviseResult(
					{ id: "rv3", type: "speech" },
					() => edited,
				),
			).toThrow(/generating/);
		});

		it("refuses an element with no result to edit", () => {
			expect(() =>
				generationQueue.reviseResult(
					{ id: "rv2", type: "speech" },
					() => edited,
				),
			).toThrow(/nothing here to edit/);
		});
	});

	describe("a node that lands", () => {
		const landing = (revise: (current: AssetResult) => AssetResult) => ({
			...imageNode("pass"),
			lands: { on: { id: "lr1", type: "image" as const }, revise },
		});

		beforeEach(async () => {
			generateMock.mockResolvedValue({ imageUrl: "a.png", durationSec: 0 });
			generationQueue.enqueueGraph([imageNode("lr1")]);
			await vi.runAllTimersAsync();
			committed.mockClear();
		});

		it("revises its target under the target's inputs and keeps nothing of its own", async () => {
			const made = versionOf(generationQueue.getGeneration("lr1"))?.inputs;
			generateMock.mockResolvedValue({ imageUrl: "b.png", durationSec: 0 });
			generationQueue.enqueueGraph([
				landing((current) => ({ ...current, imageUrl: "c.png" })),
			]);
			await vi.runAllTimersAsync();

			expect(versionOf(generationQueue.getGeneration("lr1"))).toMatchObject({
				result: { imageUrl: "c.png" },
				inputs: made,
			});
			expect(generationQueue.getJob("pass")).toBeNull();
			expect(committed.mock.calls.map(([v]) => v.elementId)).toEqual(["lr1"]);
		});

		it("ties its job to no element, having no result of its own", async () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([landing((current) => current)]);
			await vi.advanceTimersByTimeAsync(0);

			expect(generateMock.mock.calls.at(-1)?.[2]).toMatchObject({
				element: undefined,
			});
		});

		it("puts a revise that throws on itself, leaving the target alone", async () => {
			generationQueue.enqueueGraph([
				landing(() => {
					throw new Error("moved on");
				}),
			]);
			await vi.runAllTimersAsync();

			expect(generationQueue.getResult("lr1")).toMatchObject({
				imageUrl: "a.png",
			});
			expect(errorOf(generationQueue.getGeneration("pass"))).toBe("moved on");
			expect(committed).not.toHaveBeenCalled();
		});
	});

	describe("restoreVersion", () => {
		it("shows a result supplied for inputs the element has drifted from", async () => {
			const result = {
				imageUrl: "https://example.com/asset.png",
				durationSec: 0,
			};
			generateMock.mockResolvedValue(result);
			const inputs = inputsFor("p", { a: "1", b: "2" });
			generationQueue.enqueueGraph([imageNode("rr1", [], inputs)]);
			await vi.runAllTimersAsync();
			generationQueue.setError("rr1", "stale");
			expect(generationQueue.getResult("rr1")).toBeNull();

			generationQueue.restoreVersion({
				elementId: "rr1",
				elementType: "image",
				connectorType: "image",
				inputs,
				result,
				pinned: false,
			});
			expect(generationQueue.getGeneration("rr1").outcome).toMatchObject({
				state: "ready",
				result,
				inputs,
			});
		});

		it("leaves an in-flight generation running", async () => {
			const first = {
				imageUrl: "https://example.com/first.png",
				durationSec: 0,
			};
			generateMock.mockResolvedValue(first);
			const inputs = inputsFor();
			generationQueue.enqueueGraph([imageNode("rr2", [], inputs)]);
			await vi.runAllTimersAsync();

			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([
				imageNode("rr2", [], { ...inputs, prompt: "next" }),
			]);
			await vi.advanceTimersByTimeAsync(0);

			generationQueue.restoreVersion({
				elementId: "rr2",
				elementType: "image",
				connectorType: "image",
				inputs,
				result: first,
				pinned: false,
			});

			expect(generationQueue.getGeneration("rr2")).toMatchObject({
				job: { state: "generating" },
				outcome: { state: "ready", result: first },
			});
		});

		it("carries the version's provenance, so a restored upload stays pinned", async () => {
			const uploaded = {
				imageUrl: "https://example.com/up.png",
				durationSec: 0,
			};
			const shared = inputsFor();
			generateMock.mockResolvedValue({ imageUrl: "gen.png", durationSec: 0 });
			generationQueue.enqueueGraph([imageNode("rr3", [], shared)]);
			await vi.runAllTimersAsync();
			expect(versionOf(generationQueue.getGeneration("rr3"))?.pinned).toBe(
				false,
			);

			generationQueue.restoreVersion({
				elementId: "rr3",
				elementType: "image",
				connectorType: "image",
				inputs: shared,
				result: uploaded,
				pinned: true,
			});

			expect(versionOf(generationQueue.getGeneration("rr3"))).toMatchObject({
				result: uploaded,
				pinned: true,
			});
		});

		it("unpins the element when the restored version was generated", async () => {
			const generated = {
				imageUrl: "https://example.com/gen.png",
				durationSec: 0,
			};
			const shared = inputsFor();
			generationQueue.commitResult(
				imageNode("rr4", [], shared),
				{ imageUrl: "https://example.com/up.png", durationSec: 0 },
				{ pinned: true },
			);
			expect(versionOf(generationQueue.getGeneration("rr4"))?.pinned).toBe(
				true,
			);

			generationQueue.restoreVersion({
				elementId: "rr4",
				elementType: "image",
				connectorType: "image",
				inputs: shared,
				result: generated,
				pinned: false,
			});

			expect(versionOf(generationQueue.getGeneration("rr4"))).toMatchObject({
				result: generated,
				pinned: false,
			});
		});
	});

	describe("batch processing", () => {
		it("processes queued jobs after generating ones complete", async () => {
			const first = Promise.withResolvers<AssetResult>();
			generateMock
				.mockReturnValueOnce(first.promise)
				.mockReturnValueOnce(pending())
				.mockReturnValueOnce(pending())
				.mockReturnValueOnce(pending());

			generationQueue.enqueueGraph([
				imageNode("q1"),
				imageNode("q2"),
				imageNode("q3"),
				imageNode("q4"),
			]);

			expect(generationQueue.getJob("q4")?.state).toBe("queued");

			first.resolve({ imageUrl: "done", durationSec: 0 });
			await vi.advanceTimersByTimeAsync(0);

			expect(generationQueue.getJob("q1")).toBeNull();
			expect(generationQueue.getJob("q4")?.state).toBe("generating");
		});
	});

	describe("startedAt", () => {
		it("is stamped when the job starts", () => {
			vi.setSystemTime(1_000);
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("t1")]);

			expect(generationQueue.getJob("t1")).toEqual({
				state: "generating",
				startedAt: 1_000,
			});
		});
	});

	describe("committed versions", () => {
		const generate = async (id: string, imageUrl: string) => {
			generateMock.mockResolvedValue({ imageUrl, durationSec: 0 });
			generationQueue.enqueueGraph([imageNode(id)]);
			await vi.advanceTimersByTimeAsync(0);
		};

		it("announces each finished version to its listeners", async () => {
			await generate("v1", "first.png");

			expect(committed).toHaveBeenCalledWith(
				expect.objectContaining({
					elementId: "v1",
					connectorType: "image",
					pinned: false,
					result: { imageUrl: "first.png", durationSec: 0 },
				}),
			);
		});

		// A version is restored onto the element, so it has to remember the type it
		// was generated as, not just the connector that ran it.
		it("announces the element type the version was generated as", async () => {
			await generate("v3", "third.png");

			expect(committed).toHaveBeenCalledWith(
				expect.objectContaining({ elementId: "v3", elementType: "image" }),
			);
		});

		it("announces an upload as a version of its own", () => {
			const node = imageNode("v2");
			generationQueue.commitResult(
				node,
				{ imageUrl: "up.png", durationSec: 0 },
				{ pinned: true },
			);

			expect(committed).toHaveBeenCalledWith(
				expect.objectContaining({ elementId: "v2", pinned: true }),
			);
		});
	});

	describe("outcomes", () => {
		const ready = readyOutcome({ imageUrl: "u", durationSec: 2 });

		it("dumps every outcome verbatim", async () => {
			generateMock.mockResolvedValue({ imageUrl: "u", durationSec: 2 });
			generationQueue.enqueueGraph([imageNode("s1", [], inputsFor())]);
			await vi.advanceTimersByTimeAsync(0);

			expect(generationQueue.outcomes()).toEqual({ s1: ready });
		});

		it("includes failed outcomes", () => {
			generationQueue.setError("s2", "boom");
			expect(generationQueue.outcomes()).toEqual({
				s2: failedOutcome("boom"),
			});
		});
	});

	describe("initialState", () => {
		const ready = readyOutcome({ imageUrl: "u", durationSec: 2 });

		it("populates each element, idle, from its saved outcome", () => {
			const queue = new GenerationQueue({ initialState: { h1: ready } });
			expect(queue.getGeneration("h1")).toEqual(generationOf(ready));
		});

		it("keeps staleness correct after rehydration", () => {
			const queue = new GenerationQueue({ initialState: { h3: ready } });

			expect(isNodeStale(imageNode("h3", [], inputsFor()), queue)).toBe(false);
			expect(
				isNodeStale(imageNode("h3", [], inputsFor("different")), queue),
			).toBe(true);
		});
	});

	describe("progress counters", () => {
		// The progress bar composes total as jobs + generated, so these assert on
		// the two derived counters the queue exposes.
		const total = () =>
			generationQueue.getJobCount() + generationQueue.getGeneratedCount();

		it("counts every newly enqueued item as a job", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([
				imageNode("a"),
				imageNode("b"),
				imageNode("c"),
			]);

			expect(total()).toBe(3);
			expect(generationQueue.getGeneratedCount()).toBe(0);

			generationQueue.cancelAll();
		});

		it("does not count an already-queued item twice", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([imageNode("a"), imageNode("b")]);
			generationQueue.enqueueGraph([imageNode("a"), imageNode("c")]);

			expect(total()).toBe(3);

			generationQueue.cancelAll();
		});

		it("drops a cancelled item from the total instead of counting it generated", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([
				imageNode("a"),
				imageNode("b"),
				imageNode("c"),
			]);
			generationQueue.cancel("b");

			expect(total()).toBe(2);
			expect(generationQueue.getGeneratedCount()).toBe(0);

			generationQueue.cancelAll();
		});

		it("drops a discarded item from the total", () => {
			generateMock.mockReturnValue(pending());
			generationQueue.enqueueGraph([
				imageNode("a"),
				imageNode("b"),
				imageNode("c"),
			]);
			generationQueue.discard("b");

			expect(total()).toBe(2);

			generationQueue.cancelAll();
		});

		it("drops a failed item from the total so the run can still finish", async () => {
			const a = Promise.withResolvers<AssetResult>();
			const b = Promise.withResolvers<AssetResult>();
			generateMock
				.mockReturnValueOnce(a.promise)
				.mockReturnValueOnce(b.promise)
				.mockReturnValue(pending());

			generationQueue.enqueueGraph([
				imageNode("a"),
				imageNode("b"),
				imageNode("c"),
			]);
			a.reject(new Error("boom"));
			await vi.advanceTimersByTimeAsync(0);

			// The failure has no result and has no job, so it drops out of
			// both counters rather than stranding the bar below 100%.
			expect(total()).toBe(2);
			expect(generationQueue.getGeneratedCount()).toBe(0);

			b.resolve({ imageUrl: "b", durationSec: 0 });
			await vi.advanceTimersByTimeAsync(0);

			expect(total()).toBe(2);
			expect(generationQueue.getGeneratedCount()).toBe(1);

			generationQueue.cancelAll();
		});

		it("keeps earlier completions counted when items are added mid-run", async () => {
			const a = Promise.withResolvers<AssetResult>();
			const b = Promise.withResolvers<AssetResult>();
			generateMock
				.mockReturnValueOnce(a.promise)
				.mockReturnValueOnce(b.promise)
				.mockReturnValue(pending());

			generationQueue.enqueueGraph([
				imageNode("a"),
				imageNode("b"),
				imageNode("c"),
			]);
			a.resolve({ imageUrl: "a", durationSec: 0 });
			b.resolve({ imageUrl: "b", durationSec: 0 });
			await vi.advanceTimersByTimeAsync(0);

			expect(generationQueue.getGeneratedCount()).toBe(2);
			expect(total()).toBe(3);

			// Adding work mid-run grows the denominator without losing the two
			// already-finished items.
			generationQueue.enqueueGraph([
				imageNode("d"),
				imageNode("e"),
				imageNode("f"),
			]);

			expect(generationQueue.getGeneratedCount()).toBe(2);
			expect(total()).toBe(6);

			generationQueue.cancelAll();
		});

		it("keeps a completed item counted after the queue drains, and later work grows the total", async () => {
			const a = Promise.withResolvers<AssetResult>();
			generateMock.mockReturnValueOnce(a.promise).mockReturnValue(pending());

			generationQueue.enqueueGraph([imageNode("a")]);
			a.resolve({ imageUrl: "a", durationSec: 0 });
			await vi.advanceTimersByTimeAsync(0);

			expect(generationQueue.getJobCount()).toBe(0);
			expect(generationQueue.getGeneratedCount()).toBe(1);
			expect(total()).toBe(1);

			generationQueue.enqueueGraph([imageNode("b")]);

			expect(generationQueue.getGeneratedCount()).toBe(1);
			expect(total()).toBe(2);

			generationQueue.cancelAll();
		});
	});

	describe("dependency ordering", () => {
		beforeEach(() => {
			generationQueue = new GenerationQueue({ limits: { image: 2 } });
		});

		const startedIds = () => generateMock.mock.calls.map(([node]) => node.id);

		it("holds a dependent until its own dependency resolves, not just any job", async () => {
			const aliceResult = Promise.withResolvers<AssetResult>();
			generateMock.mockImplementation(({ id }) => {
				if (id === "alice") return aliceResult.promise;
				return Promise.resolve({ imageUrl: `${id}.png`, durationSec: 0 });
			});

			const alice = imageNode("alice");
			const bob = imageNode("bob");
			const image = imageNode("image", [alice]);
			generationQueue.enqueueGraph([image, bob]);
			await vi.advanceTimersByTimeAsync(0);

			// Bob finishing frees a batch slot, but the image depends on Alice.
			expect(startedIds()).toEqual(["alice", "bob"]);
			expect(generationQueue.getJob("image")?.state).toBe("queued");

			aliceResult.resolve({ imageUrl: "alice.png", durationSec: 0 });
			await vi.runAllTimersAsync();

			expect(startedIds()).toContain("image");
		});

		it("runs a waiting dependent on a result pinned over its generating dependency", async () => {
			generateMock.mockImplementation(({ id }) =>
				id === "alice"
					? pending()
					: Promise.resolve({ imageUrl: `${id}.png`, durationSec: 0 }),
			);
			const alice = imageNode("alice");
			generationQueue.enqueueGraph([imageNode("image", [alice])]);
			await vi.advanceTimersByTimeAsync(0);

			const uploaded = { imageUrl: "upload.png", durationSec: 0 };
			generationQueue.commitResult(alice, uploaded, { pinned: true });
			await vi.runAllTimersAsync();

			const imageCall = generateMock.mock.calls.find(
				([node]) => node.id === "image",
			);
			expect(imageCall?.[1]).toEqual({ alice: uploaded });
		});

		it("queues a dependency two levels down", () => {
			generateMock.mockImplementation(pending);

			const avatar = imageNode("alice");
			const frame = imageNode("img", [avatar]);
			generationQueue.enqueueGraph([imageNode("vid-1", [frame])]);

			expect(generationQueue.getJob("alice")).not.toBeNull();
			expect(generationQueue.getJob("img")).not.toBeNull();
			expect(generationQueue.getJob("vid-1")?.state).toBe("queued");
		});

		it("visits a dependency shared by two roots once", () => {
			generateMock.mockImplementation(pending);

			const avatar = imageNode("alice");
			generationQueue.enqueueGraph([
				imageNode("a", [avatar]),
				imageNode("b", [avatar]),
			]);

			expect(generationQueue.getJobCount()).toBe(3);
		});

		it("passes resolved dependency results to the dependent's job", async () => {
			generateMock.mockImplementation(({ id }) =>
				Promise.resolve({
					imageUrl: `${id}.png`,
					durationSec: 0,
				}),
			);

			const avatar = imageNode("alice");
			generationQueue.enqueueGraph([imageNode("image", [avatar])]);
			await vi.runAllTimersAsync();

			const imageCall = generateMock.mock.calls.find(
				([node]) => node.id === "image",
			);
			expect(imageCall?.[1]).toEqual({
				alice: { imageUrl: "alice.png", durationSec: 0 },
			});
		});

		it("does not mark a freshly generated dependent stale", async () => {
			generateMock.mockImplementation(({ id }) =>
				Promise.resolve({
					imageUrl: `${id}.png`,
					durationSec: 0,
				}),
			);

			const alice = imageNode("alice");
			const image = imageNode("image", [alice]);
			generationQueue.enqueueGraph([image, imageNode("bob")]);
			await vi.runAllTimersAsync();

			expect(generationQueue.getResult("image")).not.toBeNull();
			expect(isNodeStale(image, generationQueue)).toBe(false);
		});

		it("skips a dependency that is already current", async () => {
			generateMock.mockResolvedValue({ imageUrl: "x.png", durationSec: 0 });
			const avatar = imageNode("alice");
			generationQueue.commitResult(avatar, {
				imageUrl: "existing.png",
				durationSec: 0,
			});

			generationQueue.enqueueGraph([imageNode("image", [avatar])]);
			await vi.runAllTimersAsync();

			expect(startedIds()).toEqual(["image"]);
		});

		it("fails a dependent, dropping its result, when a dependency fails", async () => {
			generateMock.mockImplementation(({ id }) =>
				id === "alice"
					? Promise.reject(new Error("avatar boom"))
					: Promise.resolve({ imageUrl: "x.png", durationSec: 0 }),
			);
			vi.spyOn(console, "error").mockImplementation(() => {});

			const image = imageNode("image", [imageNode("alice")]);
			generationQueue.commitResult(image, {
				imageUrl: "existing.png",
				durationSec: 0,
			});
			generationQueue.enqueueGraph([imageNode("alice")]);
			await vi.runAllTimersAsync();
			generationQueue.enqueueGraph([image]);
			await vi.runAllTimersAsync();

			const generation = generationQueue.getGeneration("image");
			expect(generation.job).toBeNull();
			expect(versionOf(generation)).toBeNull();
			expect(errorOf(generation)).toMatch(/boom/);
		});

		it("releases a dependent that can never run instead of leaving it queued", async () => {
			generateMock.mockImplementation(({ id }) =>
				id === "alice"
					? Promise.reject(new Error("avatar boom"))
					: Promise.resolve({ imageUrl: "x.png", durationSec: 0 }),
			);
			vi.spyOn(console, "error").mockImplementation(() => {});

			generationQueue.enqueueGraph([imageNode("image", [imageNode("alice")])]);
			await vi.runAllTimersAsync();

			expect(generationQueue.getJob("image")).toBeNull();
			expect(errorOf(generationQueue.getGeneration("alice"))).toMatch(/boom/);
			expect(generationQueue.isBusy()).toBe(false);
		});

		it("carries a failure across a chain of blocked dependencies", async () => {
			generateMock.mockImplementation(({ id }) =>
				id === "c"
					? Promise.reject(new Error("root boom"))
					: Promise.resolve({ imageUrl: "x.png", durationSec: 0 }),
			);
			vi.spyOn(console, "error").mockImplementation(() => {});

			generationQueue.enqueueGraph([
				imageNode("a", [imageNode("b", [imageNode("c")])]),
			]);
			await vi.runAllTimersAsync();

			expect(errorOf(generationQueue.getGeneration("b"))).toMatch(/root boom/);
			expect(errorOf(generationQueue.getGeneration("a"))).toMatch(/root boom/);
		});

		it("names the dependency a dependent is blocked by when it fails", async () => {
			generateMock.mockImplementation(({ id }) =>
				id === "alice"
					? Promise.reject(new Error("avatar boom"))
					: Promise.resolve({ imageUrl: "x.png", durationSec: 0 }),
			);
			vi.spyOn(console, "error").mockImplementation(() => {});

			generationQueue.enqueueGraph([imageNode("image", [imageNode("alice")])]);
			await vi.runAllTimersAsync();

			expect(errorOf(generationQueue.getGeneration("image"))).toBe(
				"alice failed: avatar boom",
			);
			expect(errorOf(generationQueue.getGeneration("alice"))).toBe(
				"avatar boom",
			);
		});

		it("names each dependency a failure passes through, outermost first", async () => {
			generateMock.mockImplementation(({ id }) =>
				id === "c"
					? Promise.reject(new Error("root boom"))
					: Promise.resolve({ imageUrl: "x.png", durationSec: 0 }),
			);
			vi.spyOn(console, "error").mockImplementation(() => {});

			generationQueue.enqueueGraph([
				imageNode("a", [imageNode("b", [imageNode("c")])]),
			]);
			await vi.runAllTimersAsync();

			expect(errorOf(generationQueue.getGeneration("a"))).toBe(
				"b failed: c failed: root boom",
			);
		});

		it("releases a dependent the moment its dependency fails, while unrelated jobs still run", async () => {
			const bob = Promise.withResolvers<AssetResult>();
			generateMock.mockImplementation(({ id }) => {
				if (id === "alice") return Promise.reject(new Error("avatar boom"));
				if (id === "bob") return bob.promise;
				return Promise.resolve({ imageUrl: `${id}.png`, durationSec: 0 });
			});
			vi.spyOn(console, "error").mockImplementation(() => {});

			generationQueue.enqueueGraph([
				imageNode("image", [imageNode("alice")]),
				imageNode("bob"),
			]);
			await vi.advanceTimersByTimeAsync(0);

			expect(generationQueue.getJob("bob")?.state).toBe("generating");
			expect(generationQueue.getGeneration("image")).toEqual(
				generationOf(failedOutcome("alice failed: avatar boom")),
			);

			bob.resolve({ imageUrl: "bob.png", durationSec: 0 });
			await vi.runAllTimersAsync();
			expect(generationQueue.isBusy()).toBe(false);
		});

		it("keeps a dependent queued while its dependency waits for a slot", async () => {
			generationQueue = new GenerationQueue({ limits: { image: 1 } });
			generateMock.mockImplementation(pending);

			generationQueue.enqueueGraph([
				imageNode("bob"),
				imageNode("image", [imageNode("alice")]),
			]);
			await vi.advanceTimersByTimeAsync(0);

			expect(startedIds()).toEqual(["bob"]);
			expect(generationQueue.getJob("alice")?.state).toBe("queued");
			expect(generationQueue.getJob("image")?.state).toBe("queued");
		});

		it("leaves no error on a dependent released for a reason other than failure", async () => {
			generateMock.mockImplementation(pending);

			generationQueue.enqueueGraph([imageNode("image", [imageNode("alice")])]);
			await vi.advanceTimersByTimeAsync(0);
			generationQueue.cancel("alice");

			expect(generationQueue.getGeneration("image")).toEqual(EMPTY_GENERATION);
		});

		it("keeps a dependent's result when a retry of its earlier failed dependency is cancelled", async () => {
			generateMock.mockRejectedValueOnce(new Error("avatar boom"));
			vi.spyOn(console, "error").mockImplementation(() => {});
			const alice = imageNode("alice");
			const image = imageNode("image", [alice]);
			const result = { imageUrl: "image.png", durationSec: 0 };

			generationQueue.enqueueGraph([alice]);
			await vi.runAllTimersAsync();
			generationQueue.commitResult(image, result);
			generateMock.mockImplementation(pending);
			generationQueue.enqueueGraph([image]);
			generationQueue.cancel("alice");

			const generation = generationQueue.getGeneration("image");
			expect(generation.job).toBeNull();
			expect(versionOf(generation)?.result).toEqual(result);
		});
	});

	describe("resume", () => {
		const element = {
			id: "shot-1",
			type: "video" as const,
			inputs: inputsFor("a cat"),
		};
		const job = { jobId: "job-1", connectorType: "video" as const, element };
		const video = { videoUrl: "https://v/out.mp4", durationSec: 5 };
		const bundle = {
			id: "b1",
			type: "video",
			provider: "fal",
			result: { video: "out.mp4" },
			metadata: { durationSec: 5 },
		};
		const resume = (state: ElementJob) => generationQueue.resume([state]);

		it("commits a job that landed while no tab was open", () => {
			resume({ ...job, state: "landed", result: video });

			expect(generationQueue.getResult("shot-1")).toEqual(video);
			expect(committed).toHaveBeenCalledExactlyOnceWith({
				elementId: "shot-1",
				elementType: "video",
				connectorType: "video",
				inputs: element.inputs,
				result: video,
				pinned: false,
			});
		});

		it("shows a job that failed while no tab was open", () => {
			resume({ ...job, state: "failed", error: "flagged" });

			expect(errorOf(generationQueue.getGeneration("shot-1"))).toBe("flagged");
			expect(generationQueue.getJob("shot-1")).toBeNull();
		});

		it("shows a running job as generating and lands what it makes, submitting nothing", async () => {
			resume({ ...job, state: "running" });
			expect(generationQueue.getJob("shot-1")?.state).toBe("generating");
			await vi.advanceTimersByTimeAsync(0);
			expect(pollJobMock).toHaveBeenCalledWith(
				"job-1",
				expect.any(AbortSignal),
			);

			settleJob({ bundle, costUsd: 0.5 });
			await vi.advanceTimersByTimeAsync(0);

			expect(generationQueue.getGeneration("shot-1")).toMatchObject({
				job: null,
				outcome: {
					state: "ready",
					result: {
						videoUrl: `${AssetBundle.buildUrl("video", "fal", "b1")}/out.mp4`,
						durationSec: 5,
						costUsd: 0.5,
					},
				},
			});
			expect(generateMock).not.toHaveBeenCalled();
		});

		it("stops watching a running job the user cancels", async () => {
			resume({ ...job, state: "running" });
			await vi.advanceTimersByTimeAsync(0);
			const signal: AbortSignal = pollJobMock.mock.calls[0]?.[1];

			generationQueue.cancel("shot-1");
			settleJob({ bundle, costUsd: 0.5 });
			await vi.advanceTimersByTimeAsync(0);

			expect(signal.aborted).toBe(true);
			expect(generationQueue.getResult("shot-1")).toBeNull();
			expect(committed).not.toHaveBeenCalled();
		});
	});
});
