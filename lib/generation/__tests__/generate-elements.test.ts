import { describe, expect, it } from "vitest";
import { element } from "@/lib/canvas/__tests__/_assets";
import { generateElements } from "../generate-elements";
import { buildNodes } from "../generation-graph";
import { GenerationQueue } from "../queue";
import { buildCtx } from "./_context";

// No image capacity, so every queued node stays queued.
const heldQueue = () => new GenerationQueue({ limits: { image: 0 } });

describe("generateElements", () => {
	it("queues what has no result and skips what has nothing to generate from", () => {
		const queue = heldQueue();
		const elements = [
			element("a", "image", "a sunset"),
			element("b", "image", ""),
		];

		const report = generateElements(queue, elements, buildCtx(elements));

		expect(report).toEqual({ queued: 1, skipped: 1 });
		expect(queue.getJob("a")?.state).toBe("queued");
		expect(queue.getJob("b")).toBeNull();
	});

	it("skips what is already queued, so asking twice queues it once", () => {
		const queue = heldQueue();
		const elements = [element("a", "image", "a sunset")];
		generateElements(queue, elements, buildCtx(elements));

		expect(generateElements(queue, elements, buildCtx(elements))).toEqual({
			queued: 0,
			skipped: 1,
		});
	});

	it("skips what is generated and current, and queues it again once its prompt changes", () => {
		const queue = heldQueue();
		const elements = [element("a", "image", "a sunset")];
		const [node] = buildNodes(elements, buildCtx(elements));
		if (!node) throw new Error("no node built");
		queue.commitResult(node, { imageUrl: "https://a.png", durationSec: 0 });

		expect(generateElements(queue, elements, buildCtx(elements))).toEqual({
			queued: 0,
			skipped: 1,
		});

		const changed = [element("a", "image", "a sunrise")];
		expect(generateElements(queue, changed, buildCtx(changed))).toEqual({
			queued: 1,
			skipped: 0,
		});
	});
});
