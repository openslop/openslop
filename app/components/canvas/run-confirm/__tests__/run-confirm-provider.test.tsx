// @vitest-environment happy-dom

import { act, useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GenerationNode } from "@/lib/generation/graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { imageNode as node } from "@/lib/generation/__tests__/_graph";
import { content, scene } from "@/app/components/canvas/__tests__/_fixtures";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { useConfirmRun } from "../confirm-run-context";
import { RunConfirmProvider } from "../run-confirm-provider";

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

const queued = () =>
	["first", "second", "third"].filter((id) => queue.getJob(id) !== null);

function Run({ roots }: { roots: GenerationNode[] }) {
	const confirmRun = useConfirmRun();
	useEffect(() => confirmRun(roots), [confirmRun, roots]);
	return null;
}

let mounted: ReturnType<typeof mountOnCanvas>;

beforeEach(() => {
	queue = new GenerationQueue();
	const before = chain("noir");
	commit(before.first);
	commit(before.second);
	commit(before.third);
	mounted = mountOnCanvas(canvas);
});

const open = (roots: GenerationNode[]) =>
	mounted.render(
		<RunConfirmProvider>
			<Run roots={roots} />
		</RunConfirmProvider>,
	);

const confirm = () =>
	click('[role="alertdialog"] button[class*="bg-generate"]');
const cancel = () =>
	act(async () => {
		const button = Array.from(document.body.querySelectorAll("button")).find(
			({ textContent }) => textContent === "Cancel",
		);
		if (!button) throw new Error("no Cancel button");
		button.click();
	});

afterEach(() => mounted.unmount());

describe("RunConfirmProvider", () => {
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

	it("drops a kept row and what it alone made stale, and keeps it once confirmed", async () => {
		open([chain("watercolor").third]);

		await click('button[aria-label="Keep this one: Scene 1 · Image"]');

		expect(text()).toContain("Nothing else will regenerate");
		expect(queue.getVersion("first")?.pinned).toBe(false);
		await confirm();
		expect(queue.getVersion("first")?.pinned).toBe(true);
		expect(queued()).toEqual(["third"]);
	});

	it("keeps nothing when cancelled after keeping a row", async () => {
		open([chain("watercolor").third]);

		await click('button[aria-label="Keep this one: Scene 1 · Image"]');
		await cancel();

		expect(queue.getVersion("first")?.pinned).toBe(false);
		expect(queued()).toEqual([]);
	});

	it("runs everything it listed when confirmed", async () => {
		open([chain("watercolor").third]);

		await confirm();

		expect(queued()).toEqual(["first", "second", "third"]);
	});
});
