// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { imageNode } from "@/lib/generation/__tests__/_graph";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { RenderLayoutProvider, useLayout } from "../render-layout-context";

vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));

let canvas: ReturnType<typeof mountOnCanvas>;
let queue: GenerationQueue;
let ready: boolean;

function Reader({ onRead }: { onRead: (ready: boolean) => void }) {
	onRead(useLayout().ready);
	return null;
}

beforeEach(() => {
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectStoreProvider store={createProjectStore()}>
			<GenerationQueueProvider initialState={{}} storage={noHistory}>
				<QueueReader onRead={(read) => (queue = read)} />
				<RenderLayoutProvider>
					<Reader onRead={(read) => (ready = read)} />
				</RenderLayoutProvider>
			</GenerationQueueProvider>
		</ProjectStoreProvider>,
	);
});
afterEach(() => canvas.unmount());

it("holds the video back until the player loads, and while an element generates", async () => {
	expect(ready).toBe(false);

	await act(() => vi.dynamicImportSettled());
	expect(ready).toBe(true);

	await act(async () => queue.enqueueGraph([imageNode("fox")]));

	expect(ready).toBe(false);
});
