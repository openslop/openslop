// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { chooseFiles, pngFile } from "@/lib/upload/__tests__/_files";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import type { GenerationJob } from "@/lib/generation/element-generation";
import { buildNode } from "@/lib/generation/generation-graph";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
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
const UPLOADED = "https://cdn.example/owl.png";
vi.mock("@vercel/blob/client", () => ({
	upload: async () => ({ url: UPLOADED }),
}));
let job: GenerationJob | null;
vi.mock("../generate-controls-context", () => ({
	useGenerateControls: () => ({
		element,
		node: buildNode(element, buildCtx([element])),
		job,
	}),
}));

let queue: GenerationQueue;

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

function renderButton(running: GenerationJob | null = null) {
	job = running;
	const store = createProjectStore();
	store.getState().addMedia([{ kind: "image", name: "fox.png", url: FOX }]);
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<GenerationQueueProvider initialState={{}} storage={noHistory}>
				<QueueReader onRead={(read) => (queue = read)} />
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
}

describe("AddMediaButton", () => {
	it("pins the picked media as the element's uploaded result", async () => {
		renderButton();

		await click('button[aria-label="Add image"]');
		await click('[role="dialog"] button[aria-label="Use this"]');

		expect(queue.getResult(element.id)).toMatchObject({
			imageUrl: FOX,
			uploaded: true,
		});
	});

	it("pins a file uploaded from the computer as the element's result", async () => {
		renderButton();
		await click('button[aria-label="Add image"]');
		await chooseFiles(document.body, pngFile("owl.png"));
		await vi.waitUntil(() => queue.getResult(element.id));

		expect(queue.getResult(element.id)).toMatchObject({
			imageUrl: UPLOADED,
			uploaded: true,
		});
	});

	it("can be focused but not opened while the element generates", async () => {
		renderButton({ state: "generating", startedAt: 0 });

		const add = document.body.querySelector<HTMLButtonElement>(
			'button[aria-label="Add image"]',
		);
		add?.focus();
		expect(document.activeElement).toBe(add);
		await click('button[aria-label="Add image"]');

		expect(document.body.querySelector('[role="dialog"]')).toBeNull();
	});
});
