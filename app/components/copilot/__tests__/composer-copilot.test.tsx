// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import ComposerCopilot from "../composer-copilot";

vi.mock("@/lib/project/use-media-upload", () => ({
	useMediaUpload: () => ({ uploading: [], dropZoneProps: {} }),
}));
vi.mock("@/lib/templates/use-template", () => ({ useTemplate: () => ({}) }));
vi.mock("@/lib/connectors/use-default-models", () => ({
	useDefaultModels: () => ({ text: {} }),
}));
vi.mock("@/app/components/canvas/elements/asset-edit-context", () => ({
	useAssetEditors: () => ({}),
}));
vi.mock("@/app/components/canvas/elements/asset-strip", () => ({
	AssetStrip: ({ children }: { children: ReactNode }) => children,
	AssetStripArtStyle: () => null,
	AssetStripNamedAssets: () => null,
	AssetStripReferences: () => null,
	AssetStripMedia: () => null,
	AssetStripUploading: () => null,
}));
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
			<TooltipProvider>
				<ComposerCopilot
					value={value}
					onValueChange={onValueChange}
					onSubmit={onSubmit}
				/>
			</TooltipProvider>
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
