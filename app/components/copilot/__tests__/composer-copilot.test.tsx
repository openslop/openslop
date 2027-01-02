// @vitest-environment happy-dom

import { afterEach, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset, stored } from "@/lib/canvas/__tests__/_assets";
import { findAsset } from "@/lib/canvas/assets";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { ProjectProvider } from "@/lib/project/project-provider";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import {
	createProjectStore,
	extractStoreSnapshot,
	ProjectDataSchema,
} from "@/lib/project/store";
import { getTemplate } from "@/lib/templates/templates";
import { chooseFiles, pngFile } from "@/lib/upload/__tests__/_files";
import {
	chooseMenuItem,
	click,
	clickButton,
	mountOnCanvas,
	noHistory,
	openMenu,
	type,
} from "@/app/components/canvas/__tests__/_mount";
import ComposerCopilot from "../composer-copilot";

const uploadFile = vi.hoisted(() => vi.fn());
vi.mock("@/lib/upload/upload-file", () => ({ uploadFile }));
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
let canvas: ReturnType<typeof mountOnCanvas>;

function mount(
	brief: string,
	children: Parameters<typeof mountOnCanvas>[0] = [],
) {
	const onSubmit = vi.fn();
	const store = createProjectStore(ProjectDataSchema.parse({ brief }));
	canvas = mountOnCanvas(children);
	canvas.render(
		<ProjectProvider
			projectId="project-1"
			initialScript=""
			initialTranscript={[]}
		>
			<ProjectStoreProvider store={store}>
				<GenerationQueueProvider initialState={{}} storage={noHistory}>
					<TooltipProvider>
						<ComposerCopilot onSubmit={onSubmit} />
						<Toaster />
					</TooltipProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>
		</ProjectProvider>,
	);
	return { store, onSubmit };
}

const selector = (name: string) => `button[aria-label="${name}"]`;
const button = (name: string) =>
	document.body.querySelector<HTMLButtonElement>(selector(name));

function briefField() {
	const field = document.body.querySelector<HTMLTextAreaElement>(
		"textarea:not([aria-hidden])",
	);
	if (!field) throw new Error("the composer has no brief field");
	return field;
}

const pressEnter = (init: KeyboardEventInit = {}) =>
	act(async () =>
		briefField().dispatchEvent(
			new KeyboardEvent("keydown", { key: "Enter", bubbles: true, ...init }),
		),
	);

const pressSubmitShortcut = () => pressEnter({ ctrlKey: true });

async function attach(name: string) {
	await chooseFiles(document.body, pngFile(name));
	await vi.waitFor(() => expect(uploadFile).toHaveBeenCalled());
}

afterEach(() => canvas.unmount());

it("keeps Submit reachable while there is no brief, and does nothing on click", async () => {
	const { onSubmit } = mount("");

	expect(button("Submit")?.disabled).toBe(false);
	expect(button("Submit")?.getAttribute("aria-disabled")).toBe("true");
	await click(selector("Submit"));
	expect(onSubmit).not.toHaveBeenCalled();
});

it("submits the brief the user typed", async () => {
	const { onSubmit } = mount("a cat learns to surf");

	await click(selector("Submit"));
	expect(onSubmit).toHaveBeenCalledExactlyOnceWith("a cat learns to surf");
});

it("keeps writing on Enter alone, so a brief of several lines isn't sent early", async () => {
	const { onSubmit } = mount("a cat learns to surf");

	await pressEnter();

	expect(onSubmit).not.toHaveBeenCalled();
});

it("submits the brief behind the picked template's prefix", async () => {
	const { store, onSubmit } = mount("  greatest footballer  ");
	const template = getTemplate("celebrity-death");
	act(() => store.getState().updateScriptSettings({ template: template.id }));

	await click(selector("Submit"));
	expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
		`${template.promptPrefix} greatest footballer`,
	);
});

it("submits the brief alone once its template is removed", async () => {
	const { store, onSubmit } = mount("greatest footballer");
	act(() =>
		store.getState().updateScriptSettings({ template: "celebrity-death" }),
	);

	await click(selector("Remove template"));
	await click(selector("Submit"));

	expect(onSubmit).toHaveBeenCalledExactlyOnceWith("greatest footballer");
});

it("saves the brief with the project as the user types it", async () => {
	const { store } = mount("");

	await type(briefField(), "a cat learns to surf");

	expect(extractStoreSnapshot(store).brief).toBe("a cat learns to surf");
});

it("keeps Suggest reachable over the user's own brief, and leaves the brief alone", async () => {
	mount("a cat learns to surf");

	expect(button("Suggest an idea")?.disabled).toBe(false);
	await click(selector("Suggest an idea"));
	expect(briefField().value).toBe("a cat learns to surf");
});

it("turns YOLO mode off and on for the project before the brief is sent", async () => {
	const { store } = mount("");

	await click(selector("YOLO mode"));

	expect(store.getState().yoloMode).toBe(false);
	expect(button("YOLO mode")?.getAttribute("aria-pressed")).toBe("false");

	await click(selector("YOLO mode"));

	expect(store.getState().yoloMode).toBe(true);
});

it("holds the brief while an attached file uploads, then names the file in the message", async () => {
	const upload = Promise.withResolvers<string>();
	uploadFile.mockReturnValueOnce(upload.promise);
	const { onSubmit } = mount("");

	await type(briefField(), "make a trailer");
	await attach("fox.png");
	await pressSubmitShortcut();
	expect(onSubmit).not.toHaveBeenCalled();

	await act(async () => upload.resolve(stored("fox.png")));
	await pressSubmitShortcut();
	expect(onSubmit).toHaveBeenCalledExactlyOnceWith(
		"make a trailer\n[Attached: fox]",
	);
});

it("keeps Attach usable while a file uploads", async () => {
	uploadFile.mockReturnValue(new Promise(() => {}));
	mount("");
	await attach("fox.png");

	expect(button("Attach")?.disabled).toBe(false);
});

it.each([
	["Aspect ratio", "9:16", { aspectRatio: "9:16" }],
	["Format", "Faceless", { format: "faceless" }],
	["Language", "Spanish", { language: "es" }],
	["Length", "1-3 min", { length: "1-3m" }],
])("sets the project's %s to the one picked", async (name, pick, setting) => {
	const { store } = mount("");

	await openMenu(`button[aria-label^="${name}:"]`);
	await chooseMenuItem(pick);

	const { videoSettings, scriptSettings } = store.getState();
	expect({ ...videoSettings, ...scriptSettings }).toMatchObject(setting);
});

it("brings back the brief, assets and settings when Reset is undone", async () => {
	const { store } = mount("a cat learns to surf", [
		asset("asset_avatar", { name: "Mia" }),
	]);
	act(() => store.getState().updateVideoSettings({ aspectRatio: "9:16" }));

	await click(selector("Reset"));
	expect(briefField().value).toBe("");
	expect(
		findAsset(canvas.editor.children, "asset_avatar", "Mia"),
	).toBeUndefined();

	await act(() => new Promise((resolve) => setTimeout(resolve)));
	await clickButton("Undo");

	expect(briefField().value).toBe("a cat learns to surf");
	expect(
		findAsset(canvas.editor.children, "asset_avatar", "Mia"),
	).toBeDefined();
	expect(store.getState().videoSettings.aspectRatio).toBe("9:16");
});
