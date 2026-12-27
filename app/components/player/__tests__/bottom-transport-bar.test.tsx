// @vitest-environment happy-dom

import type { PlayerRef } from "@remotion/player";
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { click } from "@/app/components/canvas/__tests__/_mount";
import { TooltipProvider } from "@/components/ui/tooltip";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import { buildSceneSegments } from "@/lib/render/scene-segments";
import { BottomTransportBar } from "../bottom-transport-bar";
import { BottomViewProvider } from "../bottom-view-context";
import {
	PlayerControlProvider,
	usePlayerControl,
} from "../player-control-context";
import {
	PlayerPlacementProvider,
	usePlayerPlacement,
} from "../player-placement-context";
import { PlayerPlacementToggle } from "../player-placement-toggle";
import { TimelineZoomProvider } from "../timeline/timeline-zoom-context";

const layout = layoutOf([
	resolvedElement({ id: "opening", type: "video", trimDurationSec: 5 }),
	resolvedElement({
		id: "closing",
		type: "video",
		sceneId: "s2",
		sceneNumber: 2,
		trimDurationSec: 5,
	}),
]);
vi.mock("../render-layout-context", () => ({
	useLayout: () => ({
		layout,
		ready: true,
		segments: buildSceneSegments(layout),
	}),
}));

function fakePlayer() {
	const events = new EventTarget();
	const video = { frame: 0, playing: false };
	const setPlaying = (playing: boolean) => {
		video.playing = playing;
		events.dispatchEvent(new Event(playing ? "play" : "pause"));
	};
	const player = {
		addEventListener: events.addEventListener.bind(events),
		removeEventListener: events.removeEventListener.bind(events),
		getCurrentFrame: () => video.frame,
		isPlaying: () => video.playing,
		isMuted: () => false,
		getVolume: () => 1,
		seekTo: (frame: number) => (video.frame = frame),
		toggle: () => setPlaying(!video.playing),
	} as unknown as PlayerRef;
	return { video, player };
}

/** Mounts `player` as the preview does: only while the player has a place on screen. */
function Preview({ player }: { player: PlayerRef }) {
	const { placement } = usePlayerPlacement();
	const { registerPlayer } = usePlayerControl();
	const shown = placement !== "hidden";
	useEffect(() => {
		registerPlayer(shown ? player : null);
	}, [player, registerPlayer, shown]);
	return shown && <div data-testid="preview" />;
}

let root: Root;
let video: ReturnType<typeof fakePlayer>["video"];

beforeEach(async () => {
	const fake = fakePlayer();
	video = fake.video;
	root = createRoot(document.body.appendChild(document.createElement("div")));
	await act(async () =>
		root.render(
			<TooltipProvider>
				<PlayerPlacementProvider>
					<PlayerControlProvider>
						<BottomViewProvider>
							<TimelineZoomProvider>
								<Preview player={fake.player} />
								<PlayerPlacementToggle />
								<BottomTransportBar />
							</TimelineZoomProvider>
						</BottomViewProvider>
					</PlayerControlProvider>
				</PlayerPlacementProvider>
			</TooltipProvider>,
		),
	);
});

afterEach(() => act(() => root.unmount()));

describe("BottomTransportBar", () => {
	it("plays the video, then pauses it", async () => {
		await click('button[aria-label="Play"]');
		expect(video.playing).toBe(true);

		await click('button[aria-label="Pause"]');
		expect(video.playing).toBe(false);
	});

	it("brings back a hidden player when asked to play", async () => {
		await click('[aria-label="Hidden"]');
		expect(document.querySelector('[data-testid="preview"]')).toBeNull();

		await click('button[aria-label="Play"]');

		expect(document.querySelector('[data-testid="preview"]')).not.toBeNull();
	});

	it("steps scenes with the player hidden, and shows where it is", async () => {
		await click('[aria-label="Hidden"]');

		await click('button[aria-label="Next scene"]');

		expect(
			document.querySelector('button[aria-label="Scroll to Scene 2"]'),
		).not.toBeNull();
	});

	it("seeks to the point of the video the seek bar is pressed at", () => {
		const seekBar = document.querySelector(
			'[role="slider"][aria-label="Seek"]',
		);
		if (!seekBar) throw new Error("no seek bar rendered");
		vi.spyOn(seekBar, "getBoundingClientRect").mockReturnValue(
			new DOMRect(100, 0, 400, 20),
		);

		act(() => {
			seekBar.dispatchEvent(
				new PointerEvent("pointerdown", {
					bubbles: true,
					button: 0,
					pointerId: 1,
					clientX: 200,
				}),
			);
		});

		expect(video.frame).toBe(60);
	});
});
