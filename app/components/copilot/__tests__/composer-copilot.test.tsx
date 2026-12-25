// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import {
	click,
	clickButton,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import ComposerCopilot from "../composer-copilot";

vi.mock("@/lib/project/use-media-upload", () => ({
	useMediaUpload: () => ({ uploading: [], dropZoneProps: {} }),
}));
vi.mock("@/lib/templates/use-template", () => ({ useTemplate: () => ({}) }));
vi.mock("@/lib/connectors/use-default-models", () => ({
	useDefaultModels: () => ({ text: {} }),
}));
vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));
vi.mock("@/app/components/canvas/elements/asset-edit-context", () => ({
	useAssetEditors: () => ({}),
}));
vi.mock(
	"@/app/components/canvas/elements/asset-strip",
	async (importOriginal) => {
		const actual =
			await importOriginal<
				typeof import("@/app/components/canvas/elements/asset-strip")
			>();
		return {
			AssetStrip: ({ children }: { children: ReactNode }) => children,
			AssetStripArtStyle: () => null,
			AssetStripNamedAssets: () => null,
			AssetStripReferences: () => null,
			AssetStripMedia: actual.AssetStripMedia,
			AssetStripUploading: () => null,
		};
	},
);
vi.mock("@/app/components/models/text-model-select", () => ({
	TextModelSelect: () => null,
}));
vi.mock("../setting-pill", () => ({ SettingPill: () => null }));

let canvas: ReturnType<typeof mountOnCanvas>;

function mount(value: string) {
	const onValueChange = vi.fn();
	const onSubmit = vi.fn();
	const store = createProjectStore();
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<GenerationQueueProvider initialState={{}} storage={noHistory}>
				<TooltipProvider>
					<EditorPanelProvider>
						<MediaPanelProvider>
							<ComposerCopilot
								value={value}
								onValueChange={onValueChange}
								onSubmit={onSubmit}
							/>
							<Toaster />
						</MediaPanelProvider>
					</EditorPanelProvider>
				</TooltipProvider>
			</GenerationQueueProvider>
		</ProjectStoreProvider>,
	);
	return { store, onValueChange, onSubmit };
}

const selector = (name: string) => `button[aria-label="${name}"]`;
const button = (name: string) =>
	document.body.querySelector<HTMLButtonElement>(selector(name));

afterEach(() => canvas.unmount());

it("keeps Submit reachable while there is no prompt, and does nothing on click", async () => {
	const { onSubmit } = mount("");

	expect(button("Submit")?.disabled).toBe(false);
	expect(button("Submit")?.getAttribute("aria-disabled")).toBe("true");
	await click(selector("Submit"));
	expect(onSubmit).not.toHaveBeenCalled();
});

it("submits the prompt the user typed", async () => {
	const { onSubmit } = mount("a cat learns to surf");

	await click(selector("Submit"));
	expect(onSubmit).toHaveBeenCalledExactlyOnceWith("a cat learns to surf");
});

it("keeps Suggest reachable over the user's own prompt, and leaves the prompt alone", async () => {
	const { onValueChange } = mount("a cat learns to surf");

	expect(button("Suggest an idea")?.disabled).toBe(false);
	await click(selector("Suggest an idea"));
	expect(onValueChange).not.toHaveBeenCalled();
});

it("turns YOLO mode off and on for the project before the first prompt", async () => {
	const { store } = mount("");

	await click(selector("YOLO mode"));

	expect(store.getState().yoloMode).toBe(false);
	expect(button("YOLO mode")?.getAttribute("aria-pressed")).toBe("false");

	await click(selector("YOLO mode"));

	expect(store.getState().yoloMode).toBe(true);
});

it("removes an uploaded file from the hero strip and puts it back on Undo", async () => {
	const { store } = mount("");
	await act(async () =>
		store.getState().addMedia([
			{
				kind: "image",
				name: "first.png",
				url: "https://cdn.example/first.png",
				uploaded: true,
			},
			{
				kind: "image",
				name: "second.png",
				url: "https://cdn.example/second.png",
				uploaded: true,
			},
		]),
	);
	const original = store.getState().media[0];

	await click(selector("Remove first"));
	expect(store.getState().media.map((item) => item.name)).toEqual(["second"]);

	await act(() => new Promise((resolve) => setTimeout(resolve)));
	await clickButton("Undo");

	expect(store.getState().media.map((item) => item.name)).toEqual([
		"first",
		"second",
	]);
	expect(store.getState().media[0]).toEqual(original);
});
