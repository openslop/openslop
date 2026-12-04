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
	useDefaultModels: () => ({ llm: {} }),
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
vi.mock("@/app/components/models/model-select", () => ({
	ModelSelect: () => null,
	modelLabel: () => "",
	modelName: () => "",
}));
vi.mock("../setting-pill", () => ({ SettingPill: () => null }));

let canvas: ReturnType<typeof mountOnCanvas>;

function mount(value: string) {
	const onValueChange = vi.fn();
	const onSubmit = vi.fn();
	canvas = mountOnCanvas();
	canvas.render(
		<ProjectStoreProvider store={createProjectStore()}>
			<TooltipProvider>
				<ComposerCopilot
					value={value}
					onValueChange={onValueChange}
					onSubmit={onSubmit}
				/>
			</TooltipProvider>
		</ProjectStoreProvider>,
	);
	return { onValueChange, onSubmit };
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

it("submits once there is a prompt", async () => {
	const { onSubmit } = mount("a cat learns to surf");

	expect(button("Submit")?.hasAttribute("aria-disabled")).toBe(false);
	await click(selector("Submit"));
	expect(onSubmit).toHaveBeenCalledOnce();
});

it("keeps Suggest reachable over the user's own prompt, and leaves the prompt alone", async () => {
	const { onValueChange } = mount("a cat learns to surf");

	expect(button("Suggest an idea")?.disabled).toBe(false);
	await click(selector("Suggest an idea"));
	expect(onValueChange).not.toHaveBeenCalled();
});
