// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlusCircle } from "@/components/ui/icon";
import { TooltipProvider } from "@/components/ui/tooltip";
import { asset } from "@/lib/canvas/__tests__/_assets";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import type { ElementVersionStorage } from "@/lib/generation/history";
import type { ReadyMedia } from "@/lib/project/media";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import {
	chooseTileMenuItem,
	menuItems,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import { MediaAssetTile } from "../asset-tiles";
import type { TilePrimary } from "../tile-actions";

vi.mock("@/app/components/canvas/workspace-context", () => ({
	useShowWorkspace: () => true,
}));

const SHOT: ReadyMedia = {
	state: "ready",
	name: "shot",
	kind: "image",
	url: "https://cdn.example/shot.png",
};
const USE_THIS: TilePrimary = {
	label: "Use this",
	icon: PlusCircle,
	onSelect: () => {},
};
const LOAD_REQUEST = 'button[aria-label="Load the request that made shot"]';

const draft = asset("asset_media_image");
const madeTheShot: ElementVersionStorage = {
	...noHistory,
	read: async () => [
		{
			state: "ready",
			id: "made-the-shot",
			elementId: draft.id,
			createdAt: "2026-01-01T00:00:00.000Z",
			connectorType: "image",
			elementType: "asset_media_image",
			inputs: inputsFor("a shot"),
			result: { imageUrl: SHOT.url, durationSec: 0 },
			pinned: false,
		},
	],
};

let canvas: ReturnType<typeof mountOnCanvas>;
beforeEach(() => {
	canvas = mountOnCanvas([draft]);
});
afterEach(() => canvas.unmount());

const renderTile = (primary?: TilePrimary) =>
	act(async () =>
		canvas.render(
			<ProjectStoreProvider store={createProjectStore()}>
				<GenerationQueueProvider initialState={{}} storage={madeTheShot}>
					<TooltipProvider>
						<EditorPanelProvider>
							<MediaPanelProvider>
								<MediaAssetTile item={SHOT} primary={primary} />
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
});
