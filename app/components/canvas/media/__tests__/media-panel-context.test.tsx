// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import {
	EditorPanelProvider,
	useEditorPanel,
} from "@/app/components/canvas/panel/editor-panel-context";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { requireAsset } from "@/lib/canvas/assets";
import { AT, storageOf } from "@/lib/generation/__tests__/_history";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { getPromptText } from "@/lib/generation/inputs";
import { MediaAssetTile } from "@/app/components/canvas/elements/asset-tiles";
import { MediaPanelProvider, useMediaPanel } from "../media-panel-context";

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

function SwitchToVideo() {
	const { setType } = useMediaPanel();
	return (
		<button type="button" onClick={() => setType("video")}>
			Video
		</button>
	);
}

function OpenPanel() {
	const { active } = useEditorPanel();
	const { type } = useMediaPanel();
	return <output>{`${active}: ${type}`}</output>;
}

describe("MediaPanelProvider", () => {
	it("loads the request that made a video into its draft and opens the panel on it", async () => {
		const RUN = "https://cdn.example/run.mp4";
		const draft = asset("asset_media_video", { text: "a cat naps" });
		const madeTheRun = storageOf(async () => [
			{
				elementId: draft.id,
				createdAt: AT,
				connectorType: "video",
				elementType: "asset_media_video",
				inputs: inputsFor("a fox runs"),
				result: { videoUrl: RUN, durationSec: 5 },
				pinned: false,
			},
		]);
		canvas = mountOnCanvas([draft]);
		canvas.render(
			<ProjectStoreProvider store={createProjectStore()}>
				<GenerationQueueProvider initialState={{}} storage={madeTheRun}>
					<TooltipProvider>
						<EditorPanelProvider>
							<MediaPanelProvider>
								<MediaAssetTile
									item={{ kind: "video", name: "run", url: RUN }}
								/>
								<OpenPanel />
							</MediaPanelProvider>
						</EditorPanelProvider>
					</TooltipProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>,
		);
		await act(async () => {});

		await click('button[aria-label="Load the request that made run"]');

		expect(
			getPromptText(requireAsset(canvas.editor.children, "asset_media_video")),
		).toBe("a fox runs");
		expect(document.querySelector("output")?.textContent).toBe("media: video");
	});

	it("reads a draft's failed history once, not again on each render", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const read = vi.fn(() => Promise.reject(new Error("offline")));
		canvas = mountOnCanvas([asset("asset_media_image")]);
		canvas.render(
			<ProjectStoreProvider store={createProjectStore()}>
				<GenerationQueueProvider initialState={{}} storage={storageOf(read)}>
					<EditorPanelProvider>
						<MediaPanelProvider>
							<SwitchToVideo />
						</MediaPanelProvider>
					</EditorPanelProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>,
		);
		await act(async () => {});

		await click("button");

		expect(read).toHaveBeenCalledTimes(1);
	});
});
