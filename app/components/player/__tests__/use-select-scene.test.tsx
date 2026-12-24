// @vitest-environment happy-dom

import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useSelectScene } from "../use-select-scene";

const { jumpTo } = vi.hoisted(() => ({ jumpTo: vi.fn() }));
vi.mock("../player-control-context", () => ({
	usePlayerControl: () => ({ jumpTo }),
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

function renderSelectScene() {
	let selectScene: ReturnType<typeof useSelectScene> | undefined;
	function Probe() {
		selectScene = useSelectScene();
		return null;
	}
	act(() => createRoot(document.createElement("div")).render(<Probe />));
	if (!selectScene) throw new Error("useSelectScene did not render");
	return selectScene;
}

it("jumps to the scene's start", () => {
	renderSelectScene()("scene-2", 4);

	expect(jumpTo).toHaveBeenCalledExactlyOnceWith(120);
});

it("stays put for a scene with nothing on the timeline", () => {
	renderSelectScene()("scene-2", null);

	expect(jumpTo).not.toHaveBeenCalled();
});
