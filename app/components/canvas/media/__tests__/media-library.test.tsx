// @vitest-environment happy-dom

import { act } from "react";
import type { Descendant } from "slate";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore, type ProjectStore } from "@/lib/project/store";
import type { SavedOutcomes } from "@/lib/generation/element-generation";
import type { generateForElement } from "@/lib/generation/generate-for-element";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { buildNode } from "@/lib/generation/generation-graph";
import { buildCtx } from "@/lib/generation/__tests__/_context";
import { imageNode } from "@/lib/generation/__tests__/_graph";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import type { GenerationQueue } from "@/lib/generation/queue";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import {
	chooseTileMenuItem,
	click,
	clickButton,
	menuItems,
	mountOnCanvas,
	noHistory,
	openMenu,
	type,
} from "@/app/components/canvas/__tests__/_mount";
import { asset, element, stored } from "@/lib/canvas/__tests__/_assets";
import { requireAsset } from "@/lib/canvas/assets";
import { findElementById } from "@/lib/canvas/editor-ops";
import { flatAttributes } from "@/lib/canvas/element-attributes";
import { scene } from "@/lib/canvas/__tests__/_fixtures";
import type { ContentElement } from "@/lib/canvas/types";
import { toCaption } from "@/lib/captions/word-captions";
import { MediaPanelProvider } from "../media-panel-context";
import { MediaLibrary } from "../media-library";

const { generate } = vi.hoisted(() => ({
	generate: vi.fn<typeof generateForElement>(() => new Promise(() => {})),
}));
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: generate,
}));

vi.mock("@/lib/project/project-provider", () => ({
	useProjectId: () => "project-1",
}));

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));
vi.mock("@/app/components/canvas/elements/audio-player", () => ({
	AudioPlayer: () => null,
}));

let canvas: ReturnType<typeof mountOnCanvas>;
let store: ProjectStore;
let queue: GenerationQueue;
afterEach(() => canvas.unmount());

const open = (
	draft = asset("asset_media_image"),
	outcomes: SavedOutcomes = {},
	script: Descendant[] = [],
) => {
	canvas = mountOnCanvas([draft, ...script]);
	store = createProjectStore();
	canvas.render(
		<ProjectStoreProvider store={store}>
			<GenerationQueueProvider initialState={outcomes} storage={noHistory}>
				<QueueReader onRead={(read) => (queue = read)} />
				<TooltipProvider>
					<EditorPanelProvider>
						<MediaPanelProvider>
							<MediaLibrary type="image" />
						</MediaPanelProvider>
					</EditorPanelProvider>
				</TooltipProvider>
			</GenerationQueueProvider>
		</ProjectStoreProvider>,
	);
};

const SONG = {
	kind: "audio" as const,
	name: "song.mp3",
	url: "https://blob/song.mp3",
};
const openWithSong = async () => {
	open();
	await click('[role=radio][aria-label="Audio"]');
	await act(async () => store.getState().addMedia([SONG]));
};

const chooseCaptions = (action: string) =>
	chooseTileMenuItem("song", "Captions", action);

describe("MediaLibrary", () => {
	it("shows the error a draft's last generation failed with", async () => {
		const draft = asset("asset_media_image");
		open(draft, { [draft.id]: { state: "failed", error: "Out of credits" } });

		expect(document.body.textContent).not.toContain("No images yet");

		await click('button[aria-label="Generation failed: show error"]');

		expect(document.body.textContent).toContain("Out of credits");
	});

	it.each([
		["Images", asset("asset_media_image")],
		["Audio", asset("asset_media_music")],
	])("cancels a draft generating in %s", async (kind, draft) => {
		open(asset("asset_media_image"), {}, [draft]);
		await click(`[role=radio][aria-label="${kind}"]`);
		await act(async () => queue.enqueueGraph([imageNode(draft.id)]));

		await click('button[aria-label="Cancel generation"]');

		expect(queue.getJob(draft.id)).toBeNull();
		expect(document.body.textContent).toContain(`No ${kind.toLowerCase()} yet`);
	});

	it("adds what a draft generates to the library", async () => {
		const draft = asset("asset_media_image", { text: "a red fox" });
		open(draft);

		await act(async () =>
			queue.commitResult(buildNode(draft, buildCtx([draft])), {
				imageUrl: "https://a/fox",
				durationSec: 0,
			}),
		);

		expect(store.getState().media).toMatchObject([
			{ kind: "image", url: "https://a/fox" },
		]);
		expect(
			document.querySelector('button[aria-label="More actions for image"]'),
		).not.toBeNull();
	});

	it("lists the media of the kind shown and deletes an item once confirmed", async () => {
		open();
		await act(async () =>
			store
				.getState()
				.addMedia([{ kind: "audio", name: "theme.mp3", url: "https://a/t" }]),
		);

		expect(document.body.textContent).not.toContain("theme");
		await click('[role=radio][aria-label="Audio"]');
		expect(document.body.textContent).toContain("theme");

		await chooseTileMenuItem("theme", "Delete");

		expect(store.getState().media).toHaveLength(1);
		expect(document.querySelector("[role=alertdialog]")?.textContent).toContain(
			"Delete theme?",
		);

		await clickButton("Delete");

		expect(store.getState().media).toEqual([]);
	});

	it("deletes a picture from its menu once confirmed", async () => {
		open();
		await act(async () =>
			store
				.getState()
				.addMedia([{ kind: "image", name: "pic.png", url: "https://i/p" }]),
		);

		await chooseTileMenuItem("pic", "Delete");

		expect(store.getState().media).toHaveLength(1);
		expect(document.querySelector("[role=alertdialog]")?.textContent).toContain(
			"Delete pic?",
		);

		await clickButton("Delete");

		expect(store.getState().media).toEqual([]);
	});

	it("generates, regenerates and removes a file's captions from its Captions submenu", async () => {
		const words = [toCaption("hello", 0, 0.4)];
		generate.mockResolvedValue({ durationSec: 2, textTimestamps: words });
		await openWithSong();

		await chooseCaptions("Generate captions");

		expect(store.getState().media[0]?.captions).toEqual(words);

		await chooseCaptions("Regenerate captions");

		expect(generate).toHaveBeenCalledTimes(2);

		await chooseCaptions("Remove captions");
		await clickButton("Remove captions");

		expect(store.getState().media[0]?.captions).toBeUndefined();
	});

	it("still shows a file being captioned after leaving its tile and coming back", async () => {
		await openWithSong();
		await chooseCaptions("Generate captions");

		await click('[role=radio][aria-label="Images"]');
		await click('[role=radio][aria-label="Audio"]');
		await openMenu('button[aria-label="More actions for song"]');

		expect(menuItems()).toContain("Generating captions…");
		expect(menuItems()).not.toContain("Captions");
	});

	it("shows what a generated version cost in its larger view, not on the tile", async () => {
		open();
		await act(async () =>
			store.getState().addMedia([
				{
					kind: "image",
					name: "generated.png",
					url: "https://a/gen",
					costUsd: 0.12,
				},
			]),
		);
		expect(document.body.textContent).not.toContain("$");

		await click('button[aria-label="View generated larger"]');
		expect(
			document.querySelector('[role=dialog] [data-slot="badge"]')?.textContent,
		).toBe("Cost$0.12");
	});

	it("leaves the cost out of the larger view of uploaded media", async () => {
		open();
		await act(async () =>
			store.getState().addMedia([
				{
					kind: "image",
					name: "uploaded.png",
					url: "https://a/up",
					uploaded: true,
				},
			]),
		);

		await click('button[aria-label="View uploaded larger"]');
		expect(document.querySelector("[role=dialog]")?.textContent).not.toContain(
			"Cost",
		);
	});

	const PIC = stored("pic.png");
	const openWithPicture = async (visual: ContentElement) => {
		open(asset("asset_media_image"), {}, [scene([visual])]);
		await act(async () =>
			store.getState().addMedia([{ kind: "image", name: "pic.png", url: PIC }]),
		);
	};

	it("pins a picture as a scene's visual from Use as", async () => {
		await openWithPicture(element("i1", "image", "a fox"));

		await chooseTileMenuItem("pic", "Use as", "Scene visual", "Scene 1");

		expect(queue.getResult("i1")).toMatchObject({
			imageUrl: PIC,
			uploaded: true,
		});
	});

	it("opens a scene's video on a picture from Use as", async () => {
		await openWithPicture(element("v1", "video", "a fox runs"));

		await chooseTileMenuItem("pic", "Use as", "Start frame", "Scene 1");

		const [video] = findElementById(canvas.editor, "v1") ?? [];
		expect(video && flatAttributes(video)).toMatchObject({
			startFrame: PIC,
		});
	});

	it("adds a picture to a scene's reference images from Use as", async () => {
		await openWithPicture(
			element("i1", "image", "a fox", {
				referenceImagesOverride: stored("den.png"),
			}),
		);

		await chooseTileMenuItem("pic", "Use as", "Reference image", "Scene 1");

		const [image] = findElementById(canvas.editor, "i1") ?? [];
		expect(image && flatAttributes(image)).toMatchObject({
			referenceImagesOverride: `${stored("den.png")},${PIC}`,
		});
	});

	it("lists, searches and shows empty copy across all kinds on the All tab", async () => {
		open();
		await click('[role=radio][aria-label="All"]');

		expect(document.body.textContent).toContain("No media yet");
		const search = document.querySelector<HTMLInputElement>(
			'input[aria-label="Search media by name"]',
		);
		expect(search?.placeholder).toBe("Search media…");

		await act(async () =>
			store.getState().addMedia([
				{ kind: "image", name: "fox.png", url: "https://a/fox" },
				{ kind: "audio", name: "fox-song.mp3", url: "https://a/song" },
				{ kind: "video", name: "wolf.mp4", url: "https://a/wolf" },
			]),
		);

		const captions = () =>
			Array.from(
				document.querySelectorAll('[data-slot="thumbnail-caption"]'),
			).map((node) => node.textContent);
		expect(captions()).toEqual(["wolf", "fox-song", "fox"]);

		if (!search) throw new Error("missing media search field");
		await type(search, "fox");
		expect(captions()).toEqual(["fox", "fox-song"]);
	});

	it("shows drafts of every kind on the All tab", async () => {
		const imageDraft = asset("asset_media_image");
		const musicDraft = asset("asset_media_music");
		open(imageDraft, {}, [musicDraft]);
		await act(async () =>
			queue.enqueueGraph([imageNode(imageDraft.id), imageNode(musicDraft.id)]),
		);

		await click('[role=radio][aria-label="All"]');

		expect(
			document.querySelectorAll('button[aria-label="Cancel generation"]'),
		).toHaveLength(2);
		expect(document.body.textContent).toContain("Image");
		expect(document.body.textContent).toContain("Music");
	});

	it("adds a picture to the references of what the panel is making", async () => {
		await openWithPicture(element("i1", "image", "a fox"));

		await chooseTileMenuItem("pic", "Add to references");

		const draft = requireAsset(canvas.editor.children, "asset_media_image");
		expect(flatAttributes(draft)).toMatchObject({
			referenceImagesOverride: PIC,
		});
	});
});
