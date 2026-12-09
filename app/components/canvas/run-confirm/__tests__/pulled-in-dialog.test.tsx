// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GenerationNode } from "@/lib/generation/graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { imageNode as node } from "@/lib/generation/__tests__/_graph";
import { content, scene } from "@/app/components/canvas/__tests__/_fixtures";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { PulledInDialog } from "../pulled-in-dialog";

let queue: GenerationQueue;

vi.mock("@/lib/generation/generation-queue-provider", async () => {
	const { useSyncExternalStore } = await import("react");
	return {
		useGenerationQueue: () => queue,
		useQueueSelector: <T,>(select: (q: GenerationQueue) => T) =>
			useSyncExternalStore(queue.subscribe, () => select(queue)),
	};
});

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));

const commit = (target: GenerationNode) =>
	queue.commitResult(target, {
		imageUrl: `${target.id}-${target.inputs.prompt}.png`,
		durationSec: 0,
	});

/** Scene 3 carries on from scene 2, which carries on from scene 1. */
function chain(style: string) {
	const first = node("first", [], { reads: { "the art style": style } });
	const second = node("second", [first]);
	const third = node("third", [second]);
	return { first, second, third };
}

const canvas = [
	scene([content("image", "first")], "s1"),
	scene([content("image", "second")], "s2"),
	scene([content("image", "third")], "s3"),
];

const text = () => document.body.textContent ?? "";

let mounted: ReturnType<typeof mountOnCanvas>;
const onConfirm = vi.fn();
const onClose = vi.fn();

beforeEach(() => {
	queue = new GenerationQueue();
	const before = chain("noir");
	commit(before.first);
	commit(before.second);
	commit(before.third);
	onConfirm.mockReset();
	onClose.mockReset();
	mounted = mountOnCanvas(canvas);
});

const open = (roots: GenerationNode[] | undefined) =>
	mounted.render(
		<PulledInDialog roots={roots} onClose={onClose} onConfirm={onConfirm} />,
	);

// Radix holds focus and pointer events on the page while a dialog is open, so close it as the caller would.
afterEach(() => {
	open(undefined);
	mounted.unmount();
});

describe("PulledInDialog", () => {
	it("lists each result outside the run it would replace, where it is and why", () => {
		open([chain("watercolor").third]);

		expect(document.body.querySelector('[role="alertdialog"]')).not.toBeNull();
		expect(text()).toContain("This will also regenerate 2 results");
		const rows = Array.from(
			document.body.querySelectorAll(
				'[aria-label="Results that will regenerate"] li',
			),
		).map((row) => row.textContent);
		expect(rows).toEqual([
			expect.stringContaining("Scene 1 · ImageThe art style changed"),
			expect.stringContaining("Scene 2 · ImageFirst changed"),
		]);
	});

	it("drops a kept row and what it alone made stale, and recounts", async () => {
		const roots = [chain("watercolor").third];
		open(roots);

		await click('button[aria-label="Keep Scene 1 · Image as it is"]');

		expect(queue.getVersion("first")?.pinned).toBe(true);
		expect(text()).toContain("Nothing else will regenerate");
		await click('[role="alertdialog"] button[class*="bg-generate"]');
		expect(onConfirm).toHaveBeenCalledWith(roots);
	});

	it("hands the run back as asked when confirmed", async () => {
		const roots = [chain("watercolor").third];
		open(roots);

		await click('[role="alertdialog"] button[class*="bg-generate"]');

		expect(onConfirm).toHaveBeenCalledWith(roots);
	});
});
