// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { storageOf } from "@/lib/generation/__tests__/_history";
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

describe("MediaPanelProvider", () => {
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
