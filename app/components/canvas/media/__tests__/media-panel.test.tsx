// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	click,
	clickButton,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { RunConfirmProvider } from "@/app/components/canvas/run-confirm/run-confirm-provider";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { LiveGraphProvider } from "@/lib/generation/live-graph-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { MediaPanel } from "../media-panel";
import { MediaPanelProvider } from "../media-panel-context";

vi.hoisted(() => {
	// happy-dom lacks getTargetRanges, which Slate needs to listen for beforeinput.
	Object.assign(InputEvent.prototype, { getTargetRanges: () => [] });
});
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));
vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));

let queue: GenerationQueue;
let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("generates the draft of the type picked, and no other", async () => {
	const image = asset("asset_media_image", { text: "a red fox" });
	const video = asset("asset_media_video", { text: "a fox runs" });
	canvas = mountOnCanvas([image, video]);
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
							<AccountStoreProvider account={account}>
								<TooltipProvider>
									<EditorPanelProvider>
										<MediaPanelProvider>
											<MediaPanel />
										</MediaPanelProvider>
									</EditorPanelProvider>
								</TooltipProvider>
							</AccountStoreProvider>
						</RunConfirmProvider>
					</LiveGraphProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>
		</ProjectProvider>,
	);

	await click('[aria-label="Type"] [aria-label="Video"]');
	await clickButton("Generate");

	expect(queue.getJob(video.id)).not.toBeNull();
	expect(queue.getJob(image.id)).toBeNull();
});
