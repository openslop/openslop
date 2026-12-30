// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import type { UploadKind } from "@/lib/upload/upload-files";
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
		</ProjectStoreProvider>,
	);

	await chooseFiles(document.body, pngFile("fox.png"), pngFile("owl.png"));
	await vi.waitUntil(() => picked.length > 0);

	expect(picked).toEqual(["https://blob/fox.png", "https://blob/owl.png"]);
});

function openPicker(kinds: UploadKind[]) {
	const store = createProjectStore();
	store.getState().addMedia([
		{ kind: "image", name: "fox.png", url: "https://blob/fox.png" },
		{ kind: "audio", name: "song.mp3", url: "https://blob/song.mp3" },
		{ kind: "video", name: "run.mp4", url: "https://blob/run.mp4" },
	]);
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<GenerationQueueProvider initialState={{}} storage={noHistory}>
				<TooltipProvider>
					<EditorPanelProvider>
						<MediaPanelProvider>
							<MediaPicker kinds={kinds} onPick={() => {}}>
								<button type="button">Add</button>
							</MediaPicker>
						</MediaPanelProvider>
					</EditorPanelProvider>
				</TooltipProvider>
			</GenerationQueueProvider>
		</ProjectStoreProvider>,
	);
	return click("button");
}

const tabs = () =>
	[...document.querySelectorAll("[role=radio]")].map((tab) =>
		tab.getAttribute("aria-label"),
	);

it("shows under All only the kinds the picker takes", async () => {
	await openPicker(["image", "video"]);

	expect(tabs()).toEqual(["All", "Images", "Videos"]);

	await click('[role=radio][aria-label="All"]');

	const shown = document.querySelector("[role=dialog]")?.textContent;
	expect(shown).toContain("fox");
	expect(shown).toContain("run");
	expect(shown).not.toContain("song");
	expect(
		document.querySelector('button[aria-label="Upload media"]'),
	).not.toBeNull();
});

it("shows no tabs when the picker takes one kind", async () => {
	await openPicker(["image"]);

	expect(tabs()).toEqual([]);
});
