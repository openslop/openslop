// @vitest-environment happy-dom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ElementNode, GenerationNode } from "@/lib/generation/graph";
import { GenerationQueue } from "@/lib/generation/queue";
import { imageNode as node } from "@/lib/generation/__tests__/_graph";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import {
	click,
	clickButton,
	mountOnCanvas,
} from "@/app/components/canvas/__tests__/_mount";
import { useConfirmRun } from "../confirm-run-context";
import { RunConfirmProvider } from "../run-confirm-provider";

let queue: GenerationQueue;

vi.mock("@/lib/generation/generation-queue-provider", () => ({
	useGenerationQueue: () => queue,
}));

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));

const commit = (target: ElementNode) =>
	queue.commitResult(target, {
		imageUrl: `${target.id}-${target.inputs.prompt}.png`,
		durationSec: 0,
	});

const scrolls: { to: string; focused: string | undefined }[] = [];

vi.mock("../../utils/scroll-to", () => ({
	scrollToElement: (to: string) =>
		scrolls.push({ to, focused: document.activeElement?.id }),
}));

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
	return (
		<button type="button" id="run" onClick={() => confirmRun(roots)}>
			Run
		</button>
	);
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

const open = (roots: GenerationNode[]) => {
	mounted.render(
		<RunConfirmProvider>
			<Run roots={roots} />
		</RunConfirmProvider>,
	);
	document.getElementById("run")?.focus();
	return click("#run");
};

const confirm = () => click('[data-slot="alert-dialog-action"]');
const cancel = () => click('[data-slot="alert-dialog-cancel"]');

afterEach(() => mounted.unmount());

describe("RunConfirmProvider", () => {
	it("lists each result outside the run it would replace, where it is and why", async () => {
		await open([chain("watercolor").third]);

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
		await open([chain("watercolor").third]);

		await click('button[aria-label="Keep this one: Scene 1 · Image"]');

		expect(text()).toContain("Nothing else will regenerate");
		expect(queue.getVersion("first")?.pinned).toBe(false);
		await confirm();
		expect(queue.getVersion("first")?.pinned).toBe(true);
		expect(queued()).toEqual(["third"]);
	});

	it("keeps nothing when cancelled after keeping a row", async () => {
		await open([chain("watercolor").third]);

		await click('button[aria-label="Keep this one: Scene 1 · Image"]');
		await cancel();

		expect(queue.getVersion("first")?.pinned).toBe(false);
		expect(queued()).toEqual([]);
	});

	it("scrolls to what uses a result only after focus is back on the button that ran", async () => {
		scrolls.length = 0;
		await open([node("third", [chain("watercolor").first])]);

		await clickButton("Show the image that uses it");
		await vi.waitFor(() =>
			expect(scrolls).toEqual([{ to: "third", focused: "run" }]),
		);

		expect(queued()).toEqual([]);
	});

	it("names an asset by what the element using it calls it", async () => {
		const maya = asset("asset_voice", { name: "Maya" });
		const voice = (style: string) =>
			node(maya.id, [], { reads: { "the art style": style } });
		commit(voice("noir"));
		mounted.editor.children = [maya, ...canvas];

		await open([
			{ ...node("third"), dependsOn: { "Maya's voice": voice("watercolor") } },
		]);

		expect(text()).toContain("Maya's voiceThe art style changed");
	});

	it("runs everything it listed when confirmed, and still lists it while it closes", async () => {
		const exitAnimation = document.head.appendChild(
			document.createElement("style"),
		);
		exitAnimation.textContent =
			'[data-state="closed"] { animation-name: exit; }';
		await open([chain("watercolor").third]);

		await confirm();

		expect(queued()).toEqual(["first", "second", "third"]);
		expect(text()).toContain("This will also regenerate 2 results");
		exitAnimation.remove();
	});
});
