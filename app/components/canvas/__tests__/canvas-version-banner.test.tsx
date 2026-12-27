// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { imageNode } from "@/lib/generation/__tests__/_graph";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { content, fakeDocument } from "@/lib/project/__tests__/_document";
import { CanvasHistory } from "@/lib/project/canvas-history";
import { CanvasHistoryProvider } from "@/lib/project/canvas-history-provider";
import { CanvasVersionBanner } from "../canvas-version-banner";
import { clickButton, mountOnCanvas, noHistory } from "./_mount";

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));

let sloppyBusy = false;
vi.mock("@/app/components/sloppy/sloppy-provider", () => ({
	useSloppy: () => ({ loading: sloppyBusy }),
}));

const unsaved = () => Promise.reject(new Error("this test saves nothing"));

const banner = () => document.querySelector('[role="status"]')?.textContent;

let project: ReturnType<typeof fakeDocument>;
let history: CanvasHistory;
let canvas: ReturnType<typeof mountOnCanvas>;
let queue: GenerationQueue;

const render = () =>
	canvas.render(
		<GenerationQueueProvider initialState={{}} storage={noHistory}>
			<QueueReader onRead={(read) => (queue = read)} />
			<TooltipProvider>
				<CanvasHistoryProvider history={history}>
					<CanvasVersionBanner />
				</CanvasHistoryProvider>
			</TooltipProvider>
		</GenerationQueueProvider>,
	);

beforeEach(async () => {
	sloppyBusy = false;
	project = fakeDocument("latest script");
	history = new CanvasHistory(
		{
			list: async () => [],
			read: async () => content("older script"),
			create: unsaved,
			update: unsaved,
		},
		project,
	);
	await history.preview("v1");
	canvas = mountOnCanvas();
	render();
});
afterEach(() => canvas.unmount());

describe("CanvasVersionBanner", () => {
	it("keeps the version on screen on Restore", async () => {
		await clickButton("Restore this version");

		expect(project.current().script).toBe("older script");
		expect(banner()).toBe("");
	});

	it("goes back to the latest script on return to latest", async () => {
		await clickButton("return to latest");

		expect(project.current().script).toBe("latest script");
		expect(banner()).toBe("");
	});

	it("holds return to latest while Sloppy works, since the rest of its edits would land on the latest script", async () => {
		sloppyBusy = true;
		render();

		await clickButton("return to latest");

		expect(project.current().script).toBe("older script");
	});

	it("holds return to latest while a generation runs, since it would abort it", async () => {
		act(() => queue.enqueueGraph([imageNode("fox")]));

		await clickButton("return to latest");

		expect(project.current().script).toBe("older script");
	});
});
