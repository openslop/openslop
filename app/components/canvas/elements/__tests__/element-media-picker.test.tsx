// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { buildNode } from "@/lib/generation/generation-graph";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import {
	GenerationQueueProvider,
	useGenerationQueue,
} from "@/lib/generation/generation-queue-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { AddMediaButton } from "../element-media-picker";

const element = createCanvasElement("image", { text: "a fox" });
const FOX = "https://cdn.example/fox.png";

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));
vi.mock("../generate-controls-context", () => ({
	useGenerateControls: () => ({
		element,
		node: buildNode(element, buildCtx([element])),
		job: null,
	}),
}));

let queue: GenerationQueue;
function Reader({ onRead }: { onRead: (read: GenerationQueue) => void }) {
	onRead(useGenerationQueue());
	return null;
}

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

describe("AddMediaButton", () => {
	it("pins the picked media as the element's uploaded result", async () => {
		const store = createProjectStore();
		store.getState().addMedia([{ kind: "image", name: "fox.png", url: FOX }]);
		canvas = mountOnCanvas();
		canvas.render(
			<ProjectStoreProvider store={store}>
				<GenerationQueueProvider initialState={{}} storage={noHistory}>
					<Reader onRead={(read) => (queue = read)} />
					<TooltipProvider>
						<EditorPanelProvider>
							<MediaPanelProvider>
								<AddMediaButton />
							</MediaPanelProvider>
						</EditorPanelProvider>
					</TooltipProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>,
		);

		await click('button[aria-label="Add image"]');
		await click('[role="dialog"] button[aria-label="Use this"]');

		expect(queue.getResult(element.id)).toMatchObject({
			imageUrl: FOX,
			uploaded: true,
		});
	});
});
