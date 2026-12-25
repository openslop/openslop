// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Descendant } from "slate";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset, references, stored } from "@/lib/canvas/__tests__/_assets";
import { findAsset, referenceUrls } from "@/lib/canvas/assets";
import { getElementBodyText } from "@/lib/canvas/osml-serializer";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import { AssetEditProvider } from "@/app/components/canvas/elements/named-asset/asset-edit-provider";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import {
	EditorPanelProvider,
	useEditorPanel,
} from "@/app/components/canvas/panel/editor-panel-context";
import {
	chooseTileMenuItem,
	click,
	clickButton,
	menuItems,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import {
	AssetCanvasStrip,
	AssetStrip,
	AssetStripMedia,
	AssetStripReferences,
} from "../asset-strip";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/toast-error", () => ({ toastError }));

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));

let canvas: ReturnType<typeof mountOnCanvas>;
let store: ProjectStore;
afterEach(() => canvas.unmount());

const mount = (node: ReactNode, children: Descendant[] = []) => {
	canvas = mountOnCanvas(children);
	store = createProjectStore();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<GenerationQueueProvider initialState={{}} storage={noHistory}>
				<TooltipProvider>
					<EditorPanelProvider>
						<MediaPanelProvider>
							<AssetEditProvider>{node}</AssetEditProvider>
						</MediaPanelProvider>
					</EditorPanelProvider>
				</TooltipProvider>
			</GenerationQueueProvider>
		</ProjectStoreProvider>,
	);
};

const open = (tiles: ReactNode, children: Descendant[] = []) =>
	mount(<AssetStrip>{tiles}</AssetStrip>, children);

function OpenPanel() {
	const { active } = useEditorPanel();
	return <span data-open-panel={active ?? "none"} />;
}

const openCanvasStrip = (children: Descendant[] = []) =>
	mount(
		<>
			<AssetCanvasStrip />
			<OpenPanel />
		</>,
		children,
	);

const ADD = 'button[aria-label="Add asset"]';
const list = () => document.querySelector('ul[aria-label="Assets"]');
const placeholder = () => document.querySelector('[role="status"]');

const openPanel = () =>
	document.querySelector("[data-open-panel]")?.getAttribute("data-open-panel");

describe("AssetStrip", () => {
	it("opens the Assets panel from the + button, and keeps it open", async () => {
		openCanvasStrip();

		expect(openPanel()).toBe("none");
		await click(ADD);
		expect(openPanel()).toBe("assets");
		await click(ADD);
		expect(openPanel()).toBe("assets");
	});

	it("puts the + button after the last asset", () => {
		openCanvasStrip([references(stored("a.png"))]);

		expect(placeholder()).toBeNull();
		expect(
			list()?.querySelector('button[aria-label="View Reference 1 larger"]'),
		).not.toBeNull();
		expect(list()?.lastElementChild?.querySelector(ADD)).not.toBeNull();
	});

	it("brings a deleted art style back, description and all, from Undo", async () => {
		mount(
			<>
				<AssetCanvasStrip />
				<Toaster />
			</>,
			[asset("asset_style", { text: "noir" })],
		);

		await click('button[aria-label="Delete Art style"]');
		expect(findAsset(canvas.editor.children, "asset_style")).toBeUndefined();

		await act(() => new Promise((resolve) => setTimeout(resolve)));
		await clickButton("Undo");

		const style = findAsset(canvas.editor.children, "asset_style");
		expect(style && getElementBodyText(style)).toBe("noir");
	});

	const openVideo = async () => {
		open(<AssetStripMedia />);
		await act(async () =>
			store
				.getState()
				.addMedia([{ kind: "video", name: "intro.mp4", url: "https://v/i" }]),
		);
	};
	const video = () => document.body.querySelector("video[autoplay]");

	it("shows the project's media without offering to delete it", async () => {
		await openVideo();

		expect(document.body.textContent).toContain("intro");

		await chooseTileMenuItem("intro");

		expect(menuItems()).not.toContain("Delete");
		expect(menuItems()).not.toContain("Remove");
		expect(
			document.body.querySelector('button[aria-label="Delete intro"]'),
		).toBeNull();
		expect(
			document.body.querySelector('button[aria-label="Remove intro"]'),
		).toBeNull();
	});

	it("offers a Remove button on media tiles only when the caller opts in", async () => {
		const onRemove = vi.fn();
		open(<AssetStripMedia onRemove={onRemove} />);
		await act(async () =>
			store.getState().addMedia([
				{
					kind: "image",
					name: "photo.png",
					url: "https://i/photo.png",
					uploaded: true,
				},
			]),
		);

		await click('button[aria-label="Remove photo"]');

		expect(onRemove).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ name: "photo", url: "https://i/photo.png" }),
		);
	});

	it("plays a video in place from its face, and stops it", async () => {
		await openVideo();

		await click('button[aria-label="Play intro"]');
		expect(video()?.getAttribute("src")).toBe("https://v/i");

		await click('button[aria-label="Stop intro"]');
		expect(video()).toBeNull();
	});

	it("goes back to its still and says so when the video fails", async () => {
		await openVideo();
		await click('button[aria-label="Play intro"]');

		act(() => video()?.dispatchEvent(new Event("error")));

		expect(video()).toBeNull();
		expect(toastError).toHaveBeenCalledWith(
			"the file could not load",
			"Could not play video",
		);
	});

	it("shows no ⋮ on media with nothing in its menu", async () => {
		open(<AssetStripMedia />);
		await act(async () =>
			store
				.getState()
				.addMedia([{ kind: "audio", name: "voice.mp3", url: "https://a/v" }]),
		);

		expect(document.body.textContent).toContain("voice");
		expect(
			document.body.querySelector('button[aria-label^="More actions"]'),
		).toBeNull();
	});

	const openUploadedReference = async () => {
		open(<AssetStripReferences />, [references(stored("a.png"))]);
		await act(async () =>
			store
				.getState()
				.addMedia([{ kind: "image", name: "a.png", url: stored("a.png") }]),
		);
	};

	it("takes only the removed reference off the references, and keeps its file", async () => {
		open(<AssetStripReferences />, [
			references(stored("a.png"), stored("b.png")),
		]);
		await act(async () =>
			store
				.getState()
				.addMedia([{ kind: "image", name: "b.png", url: stored("b.png") }]),
		);

		await click('button[aria-label="Remove Reference 2 from references"]');

		expect(referenceUrls(canvas.editor.children)).toEqual([stored("a.png")]);
		expect(store.getState().media).toHaveLength(1);
	});

	it("offers no way to delete a reference's file", async () => {
		await openUploadedReference();

		expect(
			document.body.querySelector(
				'button[aria-label="More actions for Reference 1"]',
			),
		).toBeNull();
		expect(
			document.body.querySelector('button[aria-label="Delete Reference 1"]'),
		).toBeNull();
	});

	it("shows an uploaded reference once, as a reference", async () => {
		open(
			<>
				<AssetStripReferences />
				<AssetStripMedia />
			</>,
			[references(stored("a.png"))],
		);
		await act(async () =>
			store
				.getState()
				.addMedia([{ kind: "image", name: "a.png", url: stored("a.png") }]),
		);

		expect(
			document.querySelectorAll('[aria-label="Assets"] > li'),
		).toHaveLength(1);
		expect(
			document.querySelector('button[aria-label="View Reference 1 larger"]'),
		).not.toBeNull();
	});
});
