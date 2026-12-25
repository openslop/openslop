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
import { GenerateControlsProvider } from "../generate-controls-context";
import { OutputPreview } from "../output-preview";

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));

let queue: GenerationQueue;
let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("cancels its own element's generation and leaves the others running", async () => {
	const fox = content("image", "fox", "a red fox");
	const owl = content("image", "owl", "a snowy owl");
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
						<TooltipProvider>
							<GenerateControlsProvider element={fox}>
								<OutputPreview outputKind="image" name="Fox" />
							</GenerateControlsProvider>
						</TooltipProvider>
					</LiveGraphProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>
		</ProjectProvider>,
	);
	const context = buildCtx([fox, owl]);
	act(() =>
		queue.enqueueGraph([buildNode(fox, context), buildNode(owl, context)]),
	);

	await click('button[aria-label="Cancel generation"]');

	expect(queue.getJob("fox")).toBeNull();
	expect(queue.getJob("owl")).toMatchObject({ state: "generating" });
});
