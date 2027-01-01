// @vitest-environment happy-dom

import { act, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlusCircle } from "@/components/ui/icon";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset, labels } from "@/lib/canvas/__tests__/_assets";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import {
	failedOutcome,
	type GenerationJob,
	type SavedOutcomes,
} from "@/lib/generation/element-generation";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import type { ElementVersionStorage } from "@/lib/generation/history";
import type { MediaItem } from "@/lib/project/media";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import { AssetEditProvider } from "@/app/components/canvas/elements/named-asset/asset-edit-provider";
import {
	chooseTileMenuItem,
	click,
	menuItems,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import { MediaAssetTile, NamedAssetTile } from "../asset-tiles";
import type { TilePrimary } from "../tile-actions";

vi.mock("../named-asset/character-edit-dialog", () => ({
	CharacterEditDialog: ({ name }: { name: string }) => (
		<div data-editing={name} />
	),
}));
vi.mock("../named-asset/image-asset-edit-dialog", () => ({
	ImageAssetEditDialog: ({ name }: { name: string }) => (
		<div data-editing={name} />
	),
}));

const SHOT: MediaItem = {
	name: "shot",
	kind: "image",
	url: "https://cdn.example/shot.png",
};
const USE_THIS: TilePrimary = {
	label: "Use this",
	icon: PlusCircle,
	onSelect: () => {},
};
const UPLOAD: MediaItem = {
	name: "upload",
	kind: "image",
	url: "https://cdn.example/upload.png",
};
const LOAD_REQUEST = 'button[aria-label="Load the request that made shot"]';

const draft = asset("asset_media_image");
const red = asset("asset_avatar", { name: "Red" });
const vox = asset("asset_voice", { name: "Vox" });
const mill = asset("asset_location", { name: "Mill" });
const madeTheShot: ElementVersionStorage = {
	...noHistory,
	read: async () => [
		{
			elementId: draft.id,
			createdAt: "2026-01-01T00:00:00.000Z",
			elementType: "asset_media_image",
			inputs: inputsFor("a shot"),
			result: { imageUrl: SHOT.url, durationSec: 0 },
			pinned: false,
		},
	],
};

let canvas: ReturnType<typeof mountOnCanvas>;
beforeEach(() => {
	canvas = mountOnCanvas([draft, red, vox, mill]);
});
afterEach(() => canvas.unmount());

const renderTile = (primary?: TilePrimary, item = SHOT) =>
	renderInProject(<MediaAssetTile item={item} primary={primary} />);

const buttons = () =>
	[...document.querySelectorAll("button")].map((button) =>
		button.getAttribute("aria-label"),
	);

const renderInProject = (tile: ReactNode, outcomes: SavedOutcomes = {}) =>
	act(async () =>
		canvas.render(
			<ProjectStoreProvider store={createProjectStore()}>
				<GenerationQueueProvider initialState={outcomes} storage={madeTheShot}>
					<TooltipProvider>
						<EditorPanelProvider>
							<MediaPanelProvider>
								<AssetEditProvider>{tile}</AssetEditProvider>
							</MediaPanelProvider>
						</EditorPanelProvider>
					</TooltipProvider>
				</GenerationQueueProvider>
			</ProjectStoreProvider>,
		),
	);

describe("MediaAssetTile", () => {
	it("gives the face to the request that made the media", async () => {
		await renderTile();

		expect(document.querySelector(LOAD_REQUEST)).not.toBeNull();
		await chooseTileMenuItem("shot");
		expect(menuItems()).toEqual(["View larger"]);
	});

	it("moves the request to the menu when the caller gives the face a job", async () => {
		await renderTile(USE_THIS);

		expect(document.querySelector(LOAD_REQUEST)).toBeNull();
		expect(
			document.querySelector('button[aria-label="Use this"]'),
		).not.toBeNull();
		await chooseTileMenuItem("shot");
		expect(menuItems()).toEqual(["View larger", "Load request"]);
	});

	it("gives the face to View larger, and hides the ⋮, when no request made the media", async () => {
		await renderTile(undefined, UPLOAD);

		expect(buttons()).toEqual(["View upload larger"]);
	});

	it("never offers to view audio larger", async () => {
		await renderTile(USE_THIS, { ...UPLOAD, kind: "audio" });

		expect(buttons()).toEqual(["Use this"]);
	});
});

describe("NamedAssetTile", () => {
	it.each<GenerationJob>([
		{ state: "queued" },
		{ state: "generating", startedAt: 0 },
	])("cancels its $state job", async (job) => {
		const cancel = vi.fn();
		await renderInProject(
			<>
				<QueueReader
					onRead={(queue) => {
						vi.spyOn(queue, "getJob").mockReturnValue(job);
						queue.cancel = cancel;
					}}
				/>
				<NamedAssetTile name="Red" />
			</>,
		);

		await click('button[aria-label="Cancel generation"]');

		expect(cancel).toHaveBeenCalledExactlyOnceWith(red.id);
	});

	it("says why its picture could not be made", async () => {
		await renderInProject(<NamedAssetTile name="Red" />, {
			[red.id]: failedOutcome("the model is overloaded"),
		});

		await click('button[aria-label="Generation failed: show error"]');

		expect(document.body.textContent).toContain("the model is overloaded");
	});

	it.each(["Red", "Vox", "Mill"])(
		"opens the editor of %s, drawn, only voiced or a place, adding nothing",
		async (name) => {
			await renderInProject(<NamedAssetTile name={name} />);

			await click(`button[aria-label="Edit ${name}"]`);

			expect(document.querySelector(`[data-editing="${name}"]`)).not.toBeNull();
			expect(canvas.editor.children).toEqual([draft, red, vox, mill]);
		},
	);

	it("deletes its character and no other", async () => {
		await renderInProject(<NamedAssetTile name="Red" />);

		await click('button[aria-label="Delete Red"]');

		expect(labels(canvas.editor.children)).toEqual([
			"asset_media_image",
			"asset_voice:Vox",
			"asset_location:Mill",
		]);
	});
});
