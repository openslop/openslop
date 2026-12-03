// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createCanvasElement } from "@/lib/canvas/create-canvas-element";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { AddMediaButton } from "../element-media-picker";

const element = createCanvasElement("image", { text: "a fox" });

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));
vi.mock("../element-generation-context", () => ({
	useElementGeneration: () => ({
		element,
		node: element,
		status: { state: "idle" },
	}),
}));

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

describe("AddMediaButton", () => {
	it("opens the media picker", async () => {
		canvas = mountOnCanvas();
		canvas.render(
			<ProjectStoreProvider store={createProjectStore()}>
				<GenerationQueueProvider initialState={{}} storage={noHistory}>
					<TooltipProvider>
						<EditorPanelProvider>
							<AddMediaButton />
						</EditorPanelProvider>
					</TooltipProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>,
		);

		await click('button[aria-label="Add image"]');

		expect(
			document.body.querySelector('[role="dialog"]')?.textContent,
		).toContain("Media");
	});
});
