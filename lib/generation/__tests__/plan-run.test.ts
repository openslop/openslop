import { describe, expect, it, vi } from "vitest";
import type { ElementNode, GenerationNode } from "../graph";
import { planRun } from "../plan-run";
import { GenerationQueue } from "../queue";
import { imageNode as node } from "./_graph";

vi.mock("../generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));

const commit = (queue: GenerationQueue, target: ElementNode) =>
	queue.commitResult(target, {
		imageUrl: `${target.id}-${target.inputs.prompt}.png`,
		durationSec: 0,
	});

const ids = (nodes: GenerationNode[]) => nodes.map(({ id }) => id);

/** Scene 2's video carries on from scene 1's visual, which carries on from the opening shot. */
function chain(style: string) {
	const opening = node("opening", [], { reads: { "the art style": style } });
	const visual = node("scene-1", [opening]);
	const video = node("scene-2", [visual]);
	return { opening, visual, video };
}

/** A chain generated in the noir style, as it now stands in `style`. */
function generatedChain(style = "watercolor") {
	const queue = new GenerationQueue();
	const before = chain("noir");
	commit(queue, before.opening);
	commit(queue, before.visual);
	commit(queue, before.video);
	return { queue, ...chain(style) };
}

describe("planRun", () => {
	it("plans only what was asked for when nothing it uses needs generating", () => {
		const { queue, video } = generatedChain("noir");

		const plan = planRun([video], queue);

		expect(ids(plan.nodes)).toEqual(["scene-2"]);
		expect(plan.pulledIn).toEqual([]);
	});

	it("pulls in stale dependencies transitively, each with what uses it", () => {
		const { queue, opening, visual, video } = generatedChain();

		const plan = planRun([video], queue);

		expect(ids(plan.nodes)).toEqual(["opening", "scene-1", "scene-2"]);
		expect(
			plan.pulledIn.map(({ node, label, dependent }) => [
				node.id,
				label,
				dependent.id,
			]),
		).toEqual([
			[opening.id, "opening", visual.id],
			[visual.id, "scene-1", video.id],
		]);
	});

	it("never counts a root as pulled in", () => {
		const { queue, visual, video } = generatedChain();

		const plan = planRun([visual, video], queue);

		expect(plan.pulledIn.map(({ node }) => node.id)).toEqual(["opening"]);
	});

	it("queues a dependency with no result yet without calling it a replacement", () => {
		const queue = new GenerationQueue();
		const avatar = node("avatar");
		const shot = node("shot", [avatar]);

		const plan = planRun([shot], queue);

		expect(ids(plan.nodes)).toEqual(["avatar", "shot"]);
		expect(plan.pulledIn).toEqual([]);
	});

	it("drops a kept dependency, and what it alone made stale, without pinning it yet", () => {
		const { queue, opening, video } = generatedChain();

		const plan = planRun([video], queue, new Set([opening.id]));

		expect(ids(plan.nodes)).toEqual(["scene-2"]);
		expect(plan.pulledIn).toEqual([]);
		expect(queue.getVersion("opening")?.pinned).toBe(false);
	});

	it("never blames a kept dependency for what else is stale", () => {
		const { queue, opening } = generatedChain();
		const edited = node("scene-1", [opening], { prompt: "a new street" });
		const video = node("scene-2", [edited]);
		const causes = (kept: string[]) =>
			planRun([video], queue, new Set(kept)).pulledIn.map(({ cause }) => cause);

		expect(causes([])).toEqual([
			"The art style changed",
			"The prompt and opening changed",
		]);
		expect(causes([opening.id])).toEqual(["The prompt changed"]);
	});

	it("leaves what is behind a kept dependency alone", () => {
		const { queue, visual, video } = generatedChain();

		const plan = planRun([video], queue, new Set([visual.id]));

		expect(ids(plan.nodes)).toEqual(["scene-2"]);
		expect(plan.pulledIn).toEqual([]);
	});

	it("skips a dependency that is already generating", () => {
		const { queue, opening, video } = generatedChain();
		queue.enqueueGraph([opening]);

		const plan = planRun([video], queue);

		expect(ids(plan.nodes)).toEqual(["scene-1", "scene-2"]);
	});
});

describe("GenerationQueue.enqueuePlan", () => {
	it("pins the results the plan kept, without recording new versions", () => {
		const { queue, opening, video } = generatedChain();
		const committed = vi.fn();
		queue.onCommitted(committed);

		queue.enqueuePlan(planRun([video], queue, new Set([opening.id])));

		expect(queue.getVersion(opening.id)).toMatchObject({
			pinned: true,
			result: { imageUrl: "opening-opening.png" },
		});
		expect(committed).not.toHaveBeenCalled();
		expect(queue.getJob(opening.id)).toBeNull();
		expect(queue.getJob(video.id)).not.toBeNull();
	});

	it("adds nothing that went stale after the plan was made", () => {
		const { queue, visual, video } = generatedChain("noir");
		const plan = planRun([video], queue);

		commit(queue, node("opening", [], { prompt: "a new opening" }));
		queue.enqueuePlan(plan);

		expect(queue.getJob(visual.id)).toBeNull();
		expect(queue.getJob(video.id)).not.toBeNull();
	});
});
