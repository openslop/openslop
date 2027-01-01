// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import { buildNode } from "@/lib/generation/generation-graph";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { LiveGraphProvider } from "@/lib/generation/live-graph-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { RunConfirmProvider } from "@/app/components/canvas/run-confirm/run-confirm-provider";
import { GenerateControlsProvider } from "../generate-controls-context";
import { OutputPreview } from "../output-preview";

const generateForElement = vi.hoisted(() => vi.fn());
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement,
}));

let queue: GenerationQueue;
let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

const fox = content("image", "fox", "a red fox");
const owl = content("image", "owl", "a snowy owl");

function openFox() {
	canvas = mountOnCanvas([scene([fox, owl])]);
	canvas.render(
		<ProjectProvider
			projectId="project-1"
			initialScript=""
			initialTranscript={[]}
		>
			<ProjectStoreProvider store={createProjectStore()}>
				<GenerationQueueProvider initialState={{}} storage={noHistory}>
					<QueueReader onRead={(read) => (queue = read)} />
					<LiveGraphProvider>
						<RunConfirmProvider>
							<TooltipProvider>
								<GenerateControlsProvider element={fox}>
									<OutputPreview outputKind="image" name="Fox" />
								</GenerateControlsProvider>
							</TooltipProvider>
						</RunConfirmProvider>
					</LiveGraphProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>
		</ProjectProvider>,
	);
}

it("cancels its own element's generation and leaves the others running", async () => {
	generateForElement.mockReturnValue(new Promise(() => {}));
	openFox();
	const context = buildCtx([fox, owl]);
	act(() =>
		queue.enqueueGraph([buildNode(fox, context), buildNode(owl, context)]),
	);

	await click('button[aria-label="Cancel generation"]');

	expect(queue.getJob("fox")).toBeNull();
	expect(queue.getJob("owl")).toMatchObject({ state: "generating" });
});

it("says why its element's generation failed", async () => {
	generateForElement.mockRejectedValue(
		new Error("The model refused the prompt"),
	);
	openFox();
	await act(async () =>
		queue.enqueueGraph([buildNode(fox, buildCtx([fox, owl]))]),
	);

	await click('button[aria-label="Generation failed: show error"]');

	expect(document.body.textContent).toContain("The model refused the prompt");
});
