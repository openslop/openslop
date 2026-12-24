// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Descendant } from "slate";
import { findAsset, referenceUrls } from "@/lib/canvas/assets";
import { references, stored } from "@/lib/canvas/__tests__/_assets";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { EditorPanelProvider } from "../editor-panel-context";
import { AssetEditProvider } from "@/app/components/canvas/elements/named-asset/asset-edit-provider";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { AssetsPanel } from "../assets-panel";

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));

const UPLOADED = stored("new.png");
vi.mock("@/lib/project/use-media-upload", () => ({
	useMediaUpload: ({ onUpload }: { onUpload?: (urls: string[]) => void }) => ({
		openPicker: () => onUpload?.([UPLOADED]),
		uploading: [],
		inputElement: null,
	}),
}));

vi.mock("@/app/components/canvas/elements/style/art-style-dialog", () => ({
	ArtStyleDialog: () => <span data-dialog="asset_style" />,
}));

let canvas: ReturnType<typeof mountOnCanvas>;
afterEach(() => canvas.unmount());

const open = (children: Descendant[] = []) => {
	canvas = mountOnCanvas(children);
	const store = createProjectStore();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<GenerationQueueProvider initialState={{}} storage={noHistory}>
				<TooltipProvider>
					<EditorPanelProvider>
						<MediaPanelProvider>
							<AssetEditProvider>
								<AssetsPanel />
							</AssetEditProvider>
						</MediaPanelProvider>
					</EditorPanelProvider>
				</TooltipProvider>
			</GenerationQueueProvider>
		</ProjectStoreProvider>,
	);
};

const openDialog = () =>
	document.body.querySelector<HTMLElement>("[data-dialog]")?.dataset.dialog;

describe("AssetsPanel", () => {
	it("adds the art style and opens it from the card's add button", async () => {
		open();

		await click('button[aria-label="Add art style"]');

		expect(findAsset(canvas.editor.children, "asset_style")).toBeDefined();
		expect(openDialog()).toBe("asset_style");
	});

	it("deletes the art style from its corner button and offers to add one again", async () => {
		open();
		await click('button[aria-label="Add art style"]');

		expect(
			document.body.querySelector(
				'button[aria-label="More actions for Art style"]',
			),
		).toBeNull();

		await click('button[aria-label="Delete Art style"]');

		expect(findAsset(canvas.editor.children, "asset_style")).toBeUndefined();
		expect(
			document.body.querySelector('button[aria-label="Add art style"]'),
		).not.toBeNull();
	});

	it("offers no second art style once there is one", async () => {
		open();
		await click('button[aria-label="Add art style"]');

		expect(
			document.body.querySelector('button[aria-label="Add art style"]'),
		).toBeNull();
		expect(
			document.body.querySelector('button[aria-label="Edit Art style"]'),
		).not.toBeNull();
	});

	it("shows a reference image larger instead of opening the art style", async () => {
		open([references(stored("a.png"))]);

		await click('button[aria-label="View Reference 1 larger"]');

		expect(openDialog()).toBeUndefined();
		expect(
			document.body.querySelector(
				`[role="dialog"] img[src="${stored("a.png")}"]`,
			),
		).not.toBeNull();
	});

	it("removes only the project reference whose button was pressed", async () => {
		open([references(stored("a.png"), stored("b.png"), stored("c.png"))]);

		await click('button[aria-label="Remove Reference 1 from references"]');

		expect(referenceUrls(canvas.editor.children)).toEqual([
			stored("b.png"),
			stored("c.png"),
		]);
	});

	it("adds an uploaded project reference after the ones already there", async () => {
		open([references(stored("a.png"))]);

		await act(async () =>
			document.body
				.querySelector('button[aria-label="Add project reference"]')
				?.dispatchEvent(
					new PointerEvent("pointerdown", { bubbles: true, button: 0 }),
				),
		);
		await act(async () =>
			Array.from(
				document.body.querySelectorAll<HTMLElement>('[role="menuitem"]'),
			)
				.find((item) => item.textContent === "Upload")
				?.click(),
		);

		expect(referenceUrls(canvas.editor.children)).toEqual([
			stored("a.png"),
			UPLOADED,
		]);
	});
});
