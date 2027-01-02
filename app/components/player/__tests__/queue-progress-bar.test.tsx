// @vitest-environment happy-dom

import { act } from "react";
import { Transforms } from "slate";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { readyOutcome } from "@/lib/generation/__tests__/_generations";
import { imageNode } from "@/lib/generation/__tests__/_graph";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import type { AssetResult } from "@/lib/connectors/types";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { QueueProgressBar } from "../queue-progress-bar";

const generate = vi.hoisted(() =>
	vi.fn(() => new Promise<AssetResult>(() => {})),
);
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: generate,
}));

const picture: AssetResult = {
	imageUrl: "https://cdn/shot.png",
	durationSec: 0,
};

let canvas: ReturnType<typeof mountOnCanvas>;
let queue: GenerationQueue;
afterEach(() => canvas.unmount());

/** Opens a project whose canvas holds `shots`, with a saved picture for each of `generated`. */
function open({ shots, generated }: { shots: string[]; generated: string[] }) {
	canvas = mountOnCanvas([scene(shots.map((id) => content("image", id)))]);
	canvas.render(
		<GenerationQueueProvider
			initialState={Object.fromEntries(
				generated.map((id) => [id, readyOutcome(picture)]),
			)}
			storage={noHistory}
		>
			<QueueReader onRead={(read) => (queue = read)} />
			<QueueProgressBar />
		</GenerationQueueProvider>,
	);
}

const run = (...ids: string[]) =>
	act(async () => queue.enqueueGraph(ids.map((id) => imageNode(id))));

const bar = () => document.querySelector('[role="progressbar"]');
const label = () => bar()?.nextElementSibling?.textContent;

describe("QueueProgressBar", () => {
	it("is indeterminate before anything runs", () => {
		open({ shots: ["a", "b"], generated: ["a"] });

		expect(bar()?.getAttribute("data-state")).toBe("indeterminate");
		expect(bar()?.hasAttribute("aria-valuenow")).toBe(false);
	});

	it("reports the generated share while generating", async () => {
		open({ shots: ["a", "b", "c", "d"], generated: ["a", "b", "c"] });

		await run("d");

		expect(bar()?.getAttribute("aria-valuenow")).toBe("75");
		expect(label()).toBe("Generating 1 of 4 elements");
	});

	it("leaves out elements no longer on the canvas", async () => {
		open({ shots: ["a", "b"], generated: ["a", "deleted-1", "deleted-2"] });

		await run("b");
		expect(label()).toBe("Generating 1 of 2 elements");

		await act(async () =>
			Transforms.removeNodes(canvas.editor, { at: [0, 0] }),
		);
		expect(label()).toBe("Generating 1 of 1 elements");
	});

	it("counts an element being regenerated as under way, not as generated too", async () => {
		open({ shots: ["a", "b"], generated: ["a", "b"] });

		await run("b");

		expect(label()).toBe("Generating 1 of 2 elements");
	});

	it("leaves out a failed element, so the run can still finish", async () => {
		generate.mockRejectedValueOnce(new Error("boom"));
		open({ shots: ["a", "b"], generated: [] });

		await run("a", "b");

		expect(label()).toBe("Generating 1 of 1 elements");
	});

	it("keeps finished elements counted when more are added mid-run", async () => {
		generate.mockResolvedValueOnce(picture);
		open({ shots: ["a", "b", "c"], generated: [] });

		await run("a", "b");
		expect(label()).toBe("Generating 1 of 2 elements");

		await run("c");
		expect(label()).toBe("Generating 2 of 3 elements");
	});
});
