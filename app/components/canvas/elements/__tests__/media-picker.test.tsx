// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import { act } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { chooseFiles, pngFile } from "@/lib/upload/__tests__/_files";
import { MediaPicker } from "../media-picker";

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));
vi.mock("@/lib/upload/upload-file", () => ({
	uploadFile: async (_: string, { name }: File) => `https://blob/${name}`,
}));

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

it("hands a list every file uploaded at once", async () => {
	let picked: string[] = [];
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectStoreProvider store={createProjectStore()}>
			<TooltipProvider>
				<EditorPanelProvider>
					<MediaPicker
						kinds={["image"]}
						onPickMany={(urls) => {
							picked = urls;
						}}
					>
						<button type="button">Add</button>
					</MediaPicker>
				</EditorPanelProvider>
			</TooltipProvider>
		</ProjectStoreProvider>,
	);

	await chooseFiles(document.body, pngFile("fox.png"), pngFile("owl.png"));
	await vi.waitUntil(() => picked.length > 0);

	expect(picked).toEqual(["https://blob/fox.png", "https://blob/owl.png"]);
});

it("hides the type tabs when a picker accepts one kind", async () => {
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectStoreProvider store={createProjectStore()}>
			<TooltipProvider>
				<EditorPanelProvider>
					<MediaPicker kinds={["image"]} onPick={() => {}}>
						<button type="button">Open</button>
					</MediaPicker>
				</EditorPanelProvider>
			</TooltipProvider>
		</ProjectStoreProvider>,
	);

	await click("button");

	expect(document.querySelector('[aria-label="Media type"]')).toBeNull();
});

it("shows All first with only accepted kinds when a picker accepts multiple kinds", async () => {
	const store = createProjectStore();
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<GenerationQueueProvider storage={noHistory}>
				<TooltipProvider>
					<EditorPanelProvider>
						<MediaPanelProvider>
							<MediaPicker kinds={["image", "audio"]} onPick={() => {}}>
								<button type="button">Open</button>
							</MediaPicker>
						</MediaPanelProvider>
					</EditorPanelProvider>
				</TooltipProvider>
			</GenerationQueueProvider>
		</ProjectStoreProvider>,
	);

	await act(async () =>
		store.getState().addMedia([
			{ kind: "image", name: "fox.png", url: "https://a/fox" },
			{ kind: "video", name: "wolf.mp4", url: "https://a/wolf" },
			{ kind: "audio", name: "song.mp3", url: "https://a/song" },
		]),
	);
	await click("button");

	const tabs = Array.from(
		document.querySelectorAll('[aria-label="Media type"] [role="radio"]'),
	).map((node) => node.getAttribute("aria-label"));
	expect(tabs).toEqual(["All", "Images", "Audio"]);

	await click('[role=radio][aria-label="All"]');

	expect(
		document.querySelector('button[aria-label="Upload media"]'),
	).not.toBeNull();
	const captions = Array.from(
		document.querySelectorAll('[data-slot="thumbnail-caption"]'),
	).map((node) => node.textContent);
	expect(captions).toEqual(["song", "fox"]);
});
