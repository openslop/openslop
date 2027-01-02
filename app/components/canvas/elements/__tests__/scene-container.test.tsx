// @vitest-environment happy-dom

import type { PlayerRef } from "@remotion/player";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Editable, type RenderElementProps } from "slate-react";
import { createStore } from "zustand/vanilla";
import { DragTransferContext } from "@/app/components/canvas/dnd/drag-transfer-context";
import { MediaPanelProvider } from "@/app/components/canvas/media/media-panel-context";
import { EditorPanelProvider } from "@/app/components/canvas/panel/editor-panel-context";
import {
	PlayerControlProvider,
	usePlayerControl,
} from "@/app/components/player/player-control-context";
import { PlayerPlacementProvider } from "@/app/components/player/player-placement-context";
import { PlayingElementsProvider } from "@/app/components/scene-selection/playing-elements-context";
import { TooltipProvider } from "@/components/ui/tooltip";
import { content, scene } from "@/lib/canvas/__tests__/_fixtures";
import { isContentElement } from "@/lib/canvas/guards";
import { getContentElements, isScene } from "@/lib/canvas/scenes";
import type { Scene } from "@/lib/canvas/types";
import { readyOutcome } from "@/lib/generation/__tests__/_generations";
import { inputsFor } from "@/lib/generation/__tests__/_graph";
import { storageOf } from "@/lib/generation/__tests__/_history";
import { QueueReader } from "@/lib/generation/__tests__/_queue-reader";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { LiveGraphProvider } from "@/lib/generation/live-graph-provider";
import type { GenerationQueue } from "@/lib/generation/queue";
import { EmptyProject } from "@/lib/project/__tests__/_empty-project";
import { ProjectStoreProvider } from "@/lib/project/project-store-provider";
import { createProjectStore } from "@/lib/project/store";
import { account } from "@/lib/user/__tests__/_account";
import { AccountStoreProvider } from "@/lib/user/account-store-provider";
import { click, mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { ElementContainer } from "../element-container";
import { SceneContainer } from "../scene-container";

vi.mock("@/lib/components/waveform-bars", () => ({
	WaveformBars: () => null,
}));
vi.mock("@/app/components/sloppy/sloppy-provider", () => ({
	useSloppy: () => ({ writingScript: false }),
}));
vi.mock("@/lib/generation/generate-for-element", () => ({
	generateForElement: () => new Promise(() => {}),
}));
vi.mock("@/app/components/player/render-layout-context", async () => {
	const { useQueueSelector } =
		await import("@/lib/generation/generation-queue-provider");
	return {
		useLayout: () => ({
			ready: useQueueSelector((q) => !q.isBusy()),
			layout: {
				fps: 24,
				series: [],
				sequences: { sound: [{ element: { id: "wind" }, start: 2 }] },
			},
		}),
		useSceneSegment: ({ id }: Scene) =>
			id === "night" ? { start: 3, duration: 4 } : undefined,
	};
});

let frame: number;
let playing: boolean;
const player = {
	getCurrentFrame: () => frame,
	getContainerNode: () => null,
	isPlaying: () => playing,
	play: () => {
		playing = true;
	},
	pause: () => {
		playing = false;
	},
	seekTo: (next: number) => {
		frame = next;
	},
	addEventListener: () => {},
	removeEventListener: () => {},
} as unknown as PlayerRef;

function Preview() {
	const { registerPlayer } = usePlayerControl();
	useEffect(() => registerPlayer(player), [registerPlayer]);
	return null;
}

function renderElement({ attributes, children, element }: RenderElementProps) {
	if (isScene(element))
		return (
			<SceneContainer attributes={attributes} scene={element}>
				{children}
			</SceneContainer>
		);
	if (isContentElement(element))
		return (
			<ElementContainer attributes={attributes} element={element}>
				{children}
			</ElementContainer>
		);
	throw new Error("only scenes and elements are on this canvas");
}

let queue: GenerationQueue;
let canvas: ReturnType<typeof mountOnCanvas>;

beforeEach(() => {
	frame = 0;
	playing = false;
	canvas = mountOnCanvas([
		scene([content("sound", "rain", "heavy rain")], "storm"),
		scene(
			[content("sound", "wind", "a gale"), content("sound", "owl", "a hoot")],
			"night",
		),
	]);
	canvas.render(
		<EmptyProject>
			<ProjectStoreProvider store={createProjectStore()}>
				<AccountStoreProvider account={account}>
					<GenerationQueueProvider
						initialState={{
							owl: readyOutcome(
								{ audioUrl: "https://audio/owl.mp3", durationSec: 2 },
								{ inputs: inputsFor("a screech") },
							),
						}}
						storage={storageOf()}
					>
						<QueueReader onRead={(read) => (queue = read)} />
						<LiveGraphProvider>
							<TooltipProvider>
								<EditorPanelProvider>
									<MediaPanelProvider>
										<PlayingElementsProvider>
											<DragTransferContext value={createStore(() => null)}>
												<PlayerPlacementProvider>
													<PlayerControlProvider>
														<Preview />
														<Editable renderElement={renderElement} />
													</PlayerControlProvider>
												</PlayerPlacementProvider>
											</DragTransferContext>
										</PlayingElementsProvider>
									</MediaPanelProvider>
								</EditorPanelProvider>
							</TooltipProvider>
						</LiveGraphProvider>
					</GenerationQueueProvider>
				</AccountStoreProvider>
			</ProjectStoreProvider>
		</EmptyProject>,
	);
});
afterEach(() => canvas.unmount());

const elementIds = () =>
	getContentElements(canvas.editor.children).map(({ id }) => id);

describe("a scene on the canvas", () => {
	it("generates its own elements and no other scene's", async () => {
		await click(
			'[data-scene-id="storm"] button[aria-label="Generate 1 element in this scene"]',
		);

		expect(queue.getJob("rain")).toMatchObject({ state: "generating" });
		expect(queue.getJob("wind")).toBeNull();
		expect(queue.getJob("owl")).toBeNull();
	});

	it("deletes itself with its elements, leaving the other scenes", async () => {
		await click('[data-scene-id="storm"] button[aria-label="Delete scene"]');

		expect(elementIds()).toEqual(["wind", "owl"]);
	});

	it("plays the video from where the scene starts", async () => {
		await click('[data-scene-id="night"] button[aria-label="Play from here"]');
		await vi.waitUntil(() => playing);

		expect(frame).toBe(72);
	});
});

describe("an element's card", () => {
	const card = (id: string) => `[data-element-id="${id}"]`;

	it("deletes its element and no other", async () => {
		await click(`${card("wind")} button[aria-label="Delete element"]`);

		expect(elementIds()).toEqual(["rain", "owl"]);
	});

	it("says the result is stale once the prompt it was made from changed", () => {
		expect(document.querySelector(card("owl"))?.textContent).toContain(
			"Stale:",
		);
		expect(document.querySelector(card("wind"))?.textContent).not.toContain(
			"Stale:",
		);
	});

	it("moves the player to where its element starts when clicked", async () => {
		await click(`${card("wind")} [role="img"][aria-label="Sound"]`);

		expect(frame).toBe(48);
	});
});

it("leaves the playhead alone when asked to play while an element generates", async () => {
	await click(
		'[data-scene-id="storm"] button[aria-label="Generate 1 element in this scene"]',
	);

	await click('[data-scene-id="night"] button[aria-label="Play from here"]');

	expect(frame).toBe(0);
});
