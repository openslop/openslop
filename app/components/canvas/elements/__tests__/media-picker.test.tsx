// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import { mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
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
