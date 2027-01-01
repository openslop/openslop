// @vitest-environment happy-dom

import { act } from "react";
import { Transforms, type Descendant } from "slate";
import { afterEach, describe, expect, it, vi } from "vitest";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { getCanvasElements } from "@/lib/canvas/assets";
import { isGeneratable, type ContentElement } from "@/lib/canvas/types";
import {
	PREVIOUS_VISUAL,
	START_FRAME_ATTR,
} from "@/lib/connectors/video/start-frame";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import { buildNodes } from "@/lib/generation/generation-graph";
import {
	LiveGraphProvider,
	useResolveNode,
} from "@/lib/generation/live-graph-provider";
import { GenerationQueue } from "@/lib/generation/queue";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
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

const scrolls: { to: string; focused: string | undefined }[] = [];

vi.mock("../../utils/scroll-to", () => ({
	scrollToElement: (to: string) =>
		scrolls.push({ to, focused: document.activeElement?.id }),
}));

const carryingOn = (id: string, text: string): ContentElement => ({
	...content("video", id, text),
	generationAttributes: { [START_FRAME_ATTR]: PREVIOUS_VISUAL },
});

/** Scene 3's video carries on from scene 2's, which carries on from scene 1's image. */
const chain = (opening: string) => [
	scene([content("image", "first", opening)], "s1"),
	scene([carryingOn("second", "it walks")], "s2"),
	scene([carryingOn("third", "it sits")], "s3"),
];

/** Every element generated from `before`, so what changed since is stale. */
function generated(before: Descendant[]) {
	queue = new GenerationQueue();
	const elements = getCanvasElements(before).filter(isGeneratable);
	for (const node of buildNodes(elements, buildCtx(elements)))
		queue.commitResult(node, {
			imageUrl: `${node.id}.png`,
			videoUrl: `${node.id}.mp4`,
			durationSec: 1,
		});
}

const rows = () =>
	Array.from(
		document.body.querySelectorAll(
			'[aria-label="Results that will regenerate"] li',
		),
	).map((row) => row.textContent);

const queued = () =>
	["first", "second", "third"].filter((id) => queue.getJob(id) !== null);

function Run({ root }: { root: string }) {
	const confirmRun = useConfirmRun();
	const resolve = useResolveNode();
	const { editor } = mounted;
	const run = () => {
		const element = getCanvasElements(editor.children)
			.filter(isGeneratable)
			.find(({ id }) => id === root);
		if (element) confirmRun([resolve(element)]);
	};
	return (
		<button type="button" id="run" onClick={run}>
			Run
		</button>
	);
}

let mounted: ReturnType<typeof mountOnCanvas>;

const open = (canvas: Descendant[], root = "third") => {
	mounted = mountOnCanvas(canvas);
	mounted.render(
		<ProjectProvider
			projectId="project-1"
			initialScript=""
			initialTranscript={[]}
		>
			<ProjectStoreProvider store={createProjectStore()}>
				<LiveGraphProvider>
					<RunConfirmProvider>
						<Run root={root} />
					</RunConfirmProvider>
				</LiveGraphProvider>
			</ProjectStoreProvider>
		</ProjectProvider>,
	);
	document.getElementById("run")?.focus();
	return click("#run");
};

const confirm = () => click('[data-slot="alert-dialog-action"]');
const cancel = () => click('[data-slot="alert-dialog-cancel"]');

afterEach(() => mounted.unmount());

describe("RunConfirmProvider", () => {
	it("lists each result outside the run it would replace, where it is and why", async () => {
		generated(chain("a dog"));
		await open(chain("a cat"));

		expect(document.body.querySelector('[role="alertdialog"]')).not.toBeNull();
		expect(rows()).toEqual([
			expect.stringContaining("Scene 1 · ImageThe prompt changed"),
			expect.stringContaining("Scene 2 · Video"),
		]);
	});

	it("drops a kept row and what it alone made stale, and keeps it once confirmed", async () => {
		generated(chain("a dog"));
		await open(chain("a cat"));

		await click('button[aria-label="Keep this one: Scene 1 · Image"]');

		expect(rows()).toEqual([]);
		expect(queue.getVersion("first")?.pinned).toBe(false);
		await confirm();
		expect(queue.getVersion("first")?.pinned).toBe(true);
		expect(queued()).toEqual(["third"]);
	});

	it("keeps nothing when cancelled after keeping a row", async () => {
		generated(chain("a dog"));
		await open(chain("a cat"));

		await click('button[aria-label="Keep this one: Scene 1 · Image"]');
		await cancel();

		expect(queue.getVersion("first")?.pinned).toBe(false);
		expect(queued()).toEqual([]);
	});

	it("lists the canvas as it is now when an element is undone while open", async () => {
		generated(chain("a dog"));
		await open(chain("a cat"));

		await act(async () => Transforms.removeNodes(mounted.editor, { at: [0] }));

		expect(rows()).toEqual([expect.stringContaining("Scene 1 · Video")]);
		await confirm();
		expect(queued()).toEqual(["second", "third"]);
	});

	it("scrolls to what uses a result only after focus is back on the button that ran", async () => {
		scrolls.length = 0;
		generated(chain("a dog"));
		await open(chain("a cat"));

		await clickButton("Show what uses it");
		await vi.waitFor(() =>
			expect(scrolls).toEqual([{ to: "second", focused: "run" }]),
		);

		expect(queued()).toEqual([]);
	});

	it("names an asset by what the element using it calls it", async () => {
		const maya = (look: string) => ({
			...asset("asset_avatar", { name: "Maya", text: look }),
			id: "maya",
		});
		const canvas = (look: string) => [
			maya(look),
			scene([content("image", "shot", "{{Maya}} waves")], "s1"),
		];
		generated(canvas("tall"));

		await open(canvas("short"), "shot");

		expect(rows()).toEqual([expect.stringContaining("Maya's image")]);
	});

	it("runs everything it listed when confirmed, and still lists it while it closes", async () => {
		const exitAnimation = document.head.appendChild(
			document.createElement("style"),
		);
		exitAnimation.textContent =
			'[data-state="closed"] { animation-name: exit; }';
		generated(chain("a dog"));
		await open(chain("a cat"));

		await confirm();

		expect(queued()).toEqual(["first", "second", "third"]);
		expect(rows()).toHaveLength(2);
		exitAnimation.remove();
	});
});
