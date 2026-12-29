// @vitest-environment happy-dom

import type { PlayerRef } from "@remotion/player";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { click } from "@/app/components/canvas/__tests__/_mount";
import { scrollToScene } from "@/app/components/canvas/utils/scroll-to";
import {
	ActiveSceneProvider,
	useIsActiveScene,
} from "@/app/components/scene-selection/active-scene-context";
import {
	AutoScrollProvider,
	useAutoScroll,
} from "@/app/components/scene-selection/auto-scroll-context";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import { buildSceneSegments } from "@/lib/render/scene-segments";
import { ActiveSceneSync } from "../active-scene-sync";
import {
	PlayerControlProvider,
	usePlayerControl,
} from "../player-control-context";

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
	useLayout: () => ({ layout, segments: buildSceneSegments(layout) }),
}));
vi.mock("../player-placement-context", () => ({
	usePlayerPlacement: () => ({ showPlayer: () => {} }),
}));
vi.mock("@/app/components/canvas/utils/scroll-to", () => ({
	scrollToScene: vi.fn(),
}));

const IN_CLOSING_SCENE = 6 * layout.fps;

const playerThat = ({ isPlaying }: { isPlaying: boolean }) =>
	({
		addEventListener: () => {},
		removeEventListener: () => {},
		isPlaying: () => isPlaying,
		seekTo: () => {},
	}) as unknown as PlayerRef;

let control: ReturnType<typeof usePlayerControl>;
function Reader({ onRead }: { onRead: (value: typeof control) => void }) {
	onRead(usePlayerControl());
	return null;
}

function ClosingScene() {
	return <p>{useIsActiveScene("s2") ? "active" : "idle"}</p>;
}

function AutoScrollOff() {
	const { setEnabled } = useAutoScroll();
	return <button aria-label="Auto-scroll" onClick={() => setEnabled(false)} />;
}

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
	act(() =>
		root.render(
			<ActiveSceneProvider>
				<AutoScrollProvider>
					<PlayerControlProvider>
						<Reader onRead={(value) => (control = value)} />
						<ActiveSceneSync />
						<ClosingScene />
						<AutoScrollOff />
					</PlayerControlProvider>
				</AutoScrollProvider>
			</ActiveSceneProvider>,
		),
	);
});
afterEach(() => act(() => root.unmount()));

const reachClosingScene = (player: PlayerRef) => {
	act(() => control.registerPlayer(player));
	act(() => control.seekTo(IN_CLOSING_SCENE));
};

it("marks the scene the video is in and brings it into view on the canvas as it plays", () => {
	reachClosingScene(playerThat({ isPlaying: true }));

	expect(container.textContent).toBe("active");
	expect(scrollToScene).toHaveBeenLastCalledWith("s2");
});

it("never scrolls the canvas away while the video is paused", () => {
	reachClosingScene(playerThat({ isPlaying: false }));

	expect(container.textContent).toBe("active");
	expect(scrollToScene).not.toHaveBeenCalled();
});

it("never scrolls the canvas away with auto-scroll off", async () => {
	await click('button[aria-label="Auto-scroll"]');

	reachClosingScene(playerThat({ isPlaying: true }));

	expect(scrollToScene).not.toHaveBeenCalled();
});
