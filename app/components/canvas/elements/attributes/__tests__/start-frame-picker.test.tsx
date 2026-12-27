// @vitest-environment happy-dom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset, element, stored } from "@/lib/canvas/__tests__/_assets";
import type { GeneratableElement } from "@/lib/canvas/types";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { findElementById, requireElement } from "@/lib/canvas/editor-ops";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import {
	chooseTileMenuItem,
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { PanelSection } from "@/app/components/canvas/panel/panel-card";
import { DraftStartFrame, StartFramePicker } from "../start-frame-picker";

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));

vi.mock("../use-previous-pictures", () => ({
	usePreviousPictures: () => ({ kind: "ready", pictures: [] }),
}));
vi.mock("@/lib/project/use-media-upload", () => ({
	useMediaUpload: () => ({
		openPicker: vi.fn(),
		uploading: [],
		inputElement: null,
	}),
}));

const PICTURE = stored("frame.png");

let canvas: ReturnType<typeof mountOnCanvas>;
let store: ReturnType<typeof createProjectStore>;

afterEach(() => canvas.unmount());

function mount(video: GeneratableElement, picker: ReactNode) {
	canvas = mountOnCanvas([video]);
	store = createProjectStore();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<TooltipProvider>
				<GenerationQueueProvider initialState={{}} storage={noHistory}>
					<EditorPanelProvider>
						<MediaPanelProvider>{picker}</MediaPanelProvider>
					</EditorPanelProvider>
				</GenerationQueueProvider>
			</TooltipProvider>
		</ProjectStoreProvider>,
	);
}

function openPicker(startFrame: string, uploadedFrame?: string) {
	const video = element("v1", "video", "", {
		startFrame,
		...(uploadedFrame && { uploadedFrame }),
	});
	mount(
		video,
		<StartFramePicker
			element={video}
			attrKey="startFrame"
			label="Start frame"
		/>,
	);
	const trigger = document.body.querySelector<HTMLButtonElement>(
		'[aria-label^="Start frame:"]',
	);
	act(() => {
		trigger?.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
		);
		trigger?.click();
	});
}

const tile = (label: string) =>
	document.body.querySelector<HTMLButtonElement>(
		`[role="radio"][aria-label="${label}"]`,
	);

describe("StartFramePicker", () => {
	it("shows a picture set only as the start frame as the chosen upload", () => {
		openPicker(PICTURE);

		expect(tile("Uploaded picture")?.getAttribute("aria-checked")).toBe("true");
		expect(tile("Uploaded picture")?.querySelector("img")?.src).toBe(PICTURE);
	});

	it("shows the picture the video opens on, not another one uploaded for it", () => {
		openPicker(PICTURE, stored("other.png"));

		expect(tile("Uploaded picture")?.querySelector("img")?.src).toBe(PICTURE);
	});

	it("marks the picture as Uploaded only when the user uploaded it", () => {
		openPicker(PICTURE);
		const face = () => tile("Uploaded picture")?.textContent;
		expect(face()).not.toContain("Uploaded, not generated");

		act(() =>
			store
				.getState()
				.addMedia([
					{ kind: "image", name: "frame.png", url: PICTURE, uploaded: true },
				]),
		);
		expect(face()).toContain("Uploaded, not generated");
	});

	it("keeps that picture when another start frame is picked", () => {
		openPicker(PICTURE);

		act(() => tile("Previous scene")?.click());

		const [video] = findElementById(canvas.editor, "v1") ?? [];
		expect(video && flatAttributes(video)).toMatchObject({
			startFrame: "previous",
			uploadedFrame: PICTURE,
		});
	});

	it("opens the video on nothing once None is picked, keeping the upload", async () => {
		openPicker(PICTURE);

		await click('[role="radio"][aria-label="None"]');

		const [video] = requireElement(canvas.editor, "v1");
		expect(flatAttributes(video)).toMatchObject({
			startFrame: "none",
			uploadedFrame: PICTURE,
		});
	});

	it("opens the video on the kept upload once it is picked again", async () => {
		openPicker("previous", PICTURE);

		await click('[role="radio"][aria-label="Uploaded picture"]');

		const [video] = requireElement(canvas.editor, "v1");
		expect(flatAttributes(video)).toMatchObject({ startFrame: PICTURE });
	});

	it("moves the choice with the arrow keys", async () => {
		openPicker("none", PICTURE);
		act(() => tile("None")?.focus());

		await act(async () => {
			tile("None")?.dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }),
			);
			await new Promise((resolve) => setTimeout(resolve));
		});

		expect(document.activeElement).toBe(tile("Previous scene"));
		const [video] = findElementById(canvas.editor, "v1") ?? [];
		expect(video && flatAttributes(video)).toMatchObject({
			startFrame: "previous",
		});
	});

	it("opens the uploaded picture full size without choosing it", async () => {
		openPicker("previous", PICTURE);

		await chooseTileMenuItem("Uploaded picture", "View larger");

		const viewer = document.body.querySelectorAll('[role="dialog"]')[1];
		expect(viewer?.querySelector("img")?.src).toBe(PICTURE);
		expect(tile("Previous scene")?.getAttribute("aria-checked")).toBe("true");
	});

	it("forgets the uploaded picture from its menu", async () => {
		openPicker(PICTURE);

		await chooseTileMenuItem("Uploaded picture", "Remove");

		const [video] = findElementById(canvas.editor, "v1") ?? [];
		const attributes = video && flatAttributes(video);
		expect(attributes?.startFrame).toBe("none");
		expect(attributes).not.toHaveProperty("uploadedFrame");
	});

	it("resets another chosen start frame when the upload is removed", async () => {
		openPicker("previous", PICTURE);

		await chooseTileMenuItem("Uploaded picture", "Remove");

		const [video] = findElementById(canvas.editor, "v1") ?? [];
		const attributes = video && flatAttributes(video);
		expect(attributes?.startFrame).toBe("none");
		expect(attributes).not.toHaveProperty("uploadedFrame");
	});

	it("shows no ⋮ on a tile with no picture to view larger", () => {
		openPicker("none", PICTURE);

		expect(
			document.body.querySelector('button[aria-label="More actions for None"]'),
		).toBeNull();
		expect(
			document.body.querySelector(
				'button[aria-label="More actions for Uploaded picture"]',
			),
		).not.toBeNull();
	});

	it("opens the video on the picture picked from the media library", async () => {
		openPicker("previous");
		act(() =>
			store
				.getState()
				.addMedia([{ kind: "image", name: "frame.png", url: PICTURE }]),
		);

		await click('button[aria-label="Add start frame"]');
		await click('button[aria-label="Use this"]');

		const [video] = findElementById(canvas.editor, "v1") ?? [];
		expect(video && flatAttributes(video)).toMatchObject({
			startFrame: PICTURE,
			uploadedFrame: PICTURE,
		});
	});
});

describe("DraftStartFrame", () => {
	it("opens the draft on the picture picked from the media library", async () => {
		const draft = asset("asset_media_video");
		mount(
			draft,
			<DraftStartFrame
				element={draft}
				attrKey="startFrame"
				label="Start frame"
				Section={PanelSection}
			/>,
		);
		act(() =>
			store
				.getState()
				.addMedia([{ kind: "image", name: "frame.png", url: PICTURE }]),
		);

		await click('button[aria-label="Add start frame"]');
		await click('button[aria-label="Use this"]');

		const [video] = requireElement(canvas.editor, draft.id);
		expect(flatAttributes(video)).toMatchObject({
			startFrame: PICTURE,
			uploadedFrame: PICTURE,
		});
	});
});
