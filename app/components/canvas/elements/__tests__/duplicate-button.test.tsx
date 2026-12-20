// @vitest-environment happy-dom

import { afterEach, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getContentElements } from "@/lib/canvas/scenes";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import type { GenerationQueue } from "@/lib/generation/queue";
import { resultQueue } from "@/lib/project/__tests__/_canvas";
import { content, scene } from "@/app/components/canvas/__tests__/_fixtures";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { DuplicateButton } from "../duplicate-button";

const FOX = "https://cdn.example/fox.png";

let queue: GenerationQueue;

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("gives the copy the original's result, so it needs no new generation", async () => {
	const fox = content("image", "fox", "a red fox");
	canvas = mountOnCanvas([scene([fox])]);
	canvas.render(
		<GenerationQueueProvider
			initialState={resultQueue({ fox: { imageUrl: FOX } }).outcomes()}
			storage={noHistory}
		>
			<TooltipProvider>
				<DuplicateButton element={fox} />
				<QueueReader onRead={(read) => (queue = read)} />
			</TooltipProvider>
		</GenerationQueueProvider>,
	);

	await click('button[aria-label="Duplicate element"]');

	const [original, copy] = getContentElements(canvas.editor.children);
	expect(copy?.id).not.toBe(original?.id);
	expect(queue.getResult(original?.id ?? "")?.imageUrl).toBe(FOX);
	expect(queue.getResult(copy?.id ?? "")?.imageUrl).toBe(FOX);
});
