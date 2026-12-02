import { describe, expect, it } from "vitest";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import type { GeneratedElement } from "@/lib/canvas/types";
import { generateElements } from "../generate-elements";
import { buildNodes } from "../generation-graph";
import { GenerationQueue } from "../queue";
import { buildCtx } from "./_context";

const image = (id: string, text: string) =>
	createCanvasElement("image", { id, text }) as GeneratedElement;

// No image capacity, so every queued node stays queued.
const heldQueue = () => new GenerationQueue({ limits: { image: 0 } });

describe("generateElements", () => {
	it("queues what has no result and skips what has nothing to generate from", () => {
		const queue = heldQueue();
		const elements = [image("a", "a sunset"), image("b", "")];

		const report = generateElements(queue, elements, buildCtx(elements));

		expect(report).toEqual({ queued: 1, skipped: 1 });
		expect(queue.getElementSnapshot("a").status).toBe("queued");
		expect(queue.getElementSnapshot("b").status).toBe("idle");
	});

	it("skips what is already queued, so asking twice queues it once", () => {
		const queue = heldQueue();
		const elements = [image("a", "a sunset")];
		generateElements(queue, elements, buildCtx(elements));

		expect(generateElements(queue, elements, buildCtx(elements))).toEqual({
			queued: 0,
			skipped: 1,
		});
	});

	it("skips what is generated and current, and queues it again once its prompt changes", () => {
		const queue = heldQueue();
		const elements = [image("a", "a sunset")];
		const [node] = buildNodes(elements, buildCtx(elements));
		if (!node) throw new Error("no node built");
		queue.commitResult(node, { imageUrl: "https://a.png", durationSec: 0 });

		expect(generateElements(queue, elements, buildCtx(elements))).toEqual({
			queued: 0,
			skipped: 1,
		});

		const changed = [image("a", "a sunrise")];
		expect(generateElements(queue, changed, buildCtx(changed))).toEqual({
			queued: 1,
			skipped: 0,
		});
	});
});
