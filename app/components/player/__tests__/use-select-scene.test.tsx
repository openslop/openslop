// @vitest-environment happy-dom

import type { PlayerRef } from "@remotion/player";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSelectScene } from "../use-select-scene";

let player: PlayerRef;
vi.mock("../player-control-context", () => ({
	usePlayerControl: () => ({ player }),
}));
vi.mock("../render-layout-context", () => ({
	useLayout: () => ({ layout: { fps: 30, totalDurationSec: 60 } }),
}));
vi.mock("@/app/components/scene-selection/active-scene-context", () => ({
	useSetActiveSceneId: () => () => {},
}));
vi.mock("@/app/components/canvas/utils/scroll-to", () => ({
	scrollToScene: () => {},
}));

beforeEach(() => {
	vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });
});

function renderSelectScene({ playing }: { playing: boolean }) {
	const calls: string[] = [];
	player = {
		isPlaying: () => playing,
		pause: () => calls.push("pause"),
		seekTo: (frame: number) => calls.push(`seekTo:${frame}`),
		play: () => calls.push("play"),
		getContainerNode: () => null,
	} as unknown as PlayerRef;
	let selectScene: ReturnType<typeof useSelectScene> | undefined;
	function Probe() {
		selectScene = useSelectScene();
		return null;
	}
	act(() => createRoot(document.createElement("div")).render(<Probe />));
	if (!selectScene) throw new Error("useSelectScene did not render");
	return { selectScene, calls };
}

describe("useSelectScene", () => {
	it("keeps playing from the scene a frame after the seek", () => {
		const { selectScene, calls } = renderSelectScene({ playing: true });

		selectScene("scene-2", 4);

		expect(calls).toEqual(["pause", "seekTo:120"]);
		vi.advanceTimersToNextFrame();
		expect(calls).toEqual(["pause", "seekTo:120", "play"]);
	});

	it("only seeks a paused player", () => {
		const { selectScene, calls } = renderSelectScene({ playing: false });

		selectScene("scene-2", 4);
		vi.advanceTimersToNextFrame();

		expect(calls).toEqual(["seekTo:120"]);
	});
});
