// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import type { ResolvedElement } from "@/lib/render/types";

const mocks = vi.hoisted(() => ({
	jumpTo: vi.fn(),
	seekTo: vi.fn(),
	scrollToElement: vi.fn(),
	scrollToScene: vi.fn(),
	layout: null as unknown as ReturnType<typeof layoutOf>,
}));

vi.mock("@/app/components/canvas/utils/scroll-to", () => ({
	scrollToElement: mocks.scrollToElement,
	scrollToScene: mocks.scrollToScene,
}));

vi.mock("../../player-control-context", () => ({
	usePlayerControl: () => ({ player: null, registerPlayer: () => {} }),
}));

vi.mock("../../render-layout-context", () => ({
	useLayout: () => ({
		layout: mocks.layout,
		ready: true,
		segments: [],
		scenes: [],
	}),
}));

vi.mock("../../use-player-scrub", () => ({
	usePlayerScrub: () => ({
		start: vi.fn(),
		seekTo: mocks.seekTo,
		end: vi.fn(),
		jumpTo: mocks.jumpTo,
	}),
}));

vi.mock("../timeline-zoom-context", () => ({
	RULER_TAIL_PX: 32,
	useTimelineZoomContext: () => ({
		viewportRef: { current: null },
		pxPerSec: 10,
		zoom: 1,
		setZoom: vi.fn(),
		zoomIn: vi.fn(),
		zoomOut: vi.fn(),
	}),
}));

vi.mock("../use-trim-snap", () => ({
	useTrimSnap: () => ({
		snap: { targets: () => [], onSnap: () => {} },
		guide: { current: null },
	}),
}));

vi.mock("../use-clip-trim", () => ({
	useClipTrim: (clip: { duration: number }) => ({
		trim: { trimDurationSec: clip.duration, trimStartSec: 0 },
		trimming: false,
		extensionSec: 0,
		handleProps: {},
	}),
}));

vi.mock("../timeline-clip", () => ({
	ClipOutline: () => null,
	TimelineClip: ({ label }: { label: string }) => <span>{label}</span>,
	TimelineCaptionClip: () => <span>caption</span>,
	TimelineExtension: () => null,
}));

vi.mock("../timeline-trim-handle", () => ({ TimelineTrimHandles: () => null }));
vi.mock("../timeline-playhead", () => ({ TimelinePlayhead: () => null }));
vi.mock("../timeline-ruler", () => ({ TimelineRuler: () => null }));
vi.mock("../timeline-hover-head", () => ({ TimelineHoverHead: () => null }));
vi.mock("../timeline-snap-guide", () => ({ TimelineSnapGuide: () => null }));

const { Timeline } = await import("../timeline");

const element = (over: Partial<ResolvedElement>): ResolvedElement => ({
	id: "visual",
	type: "video",
	role: "foreground",
	layer: "visual",
	sceneId: "s1",
	sceneNumber: 1,
	prompt: "slow pan",
	url: "https://vid/a.mp4",
	trimDurationSec: 4,
	mediaDurationSec: 4,
	trimStartSec: 0,
	loops: 1,
	loop: false,
	volume: 5,
	motion: "none",
	...over,
});

const container = document.body.appendChild(document.createElement("div"));
let root: Root;

beforeEach(() => {
	root = createRoot(container);
	mocks.jumpTo.mockClear();
	mocks.seekTo.mockClear();
	mocks.scrollToElement.mockClear();
	mocks.scrollToScene.mockClear();
});

afterEach(() => {
	act(() => root.unmount());
	container.replaceChildren();
});

/** Two scenes, each one four-second visual, so the second clip starts at 4 s. */
function renderTimeline(elements: ResolvedElement[]) {
	mocks.layout = layoutOf(elements);
	act(() => root.render(<Timeline />));
}

const clipButtons = () =>
	Array.from(container.querySelectorAll<HTMLButtonElement>("button"));

describe("Timeline clip clicks", () => {
	it("scrolls the canvas to the clip's own element, not its scene", () => {
		renderTimeline([
			element({ id: "first", sceneId: "s1", sceneNumber: 1 }),
			element({
				id: "second",
				sceneId: "s2",
				sceneNumber: 2,
				prompt: "second shot",
			}),
		]);

		const second = clipButtons().find((button) =>
			button.textContent?.includes("second shot"),
		);
		expect(second).not.toBeUndefined();
		act(() => second?.click());

		expect(mocks.scrollToElement).toHaveBeenCalledWith("second");
		expect(mocks.scrollToScene).not.toHaveBeenCalled();
	});

	it("seeks to the clip's start and leaves the playing state alone", () => {
		renderTimeline([
			element({ id: "first", sceneId: "s1", sceneNumber: 1 }),
			element({
				id: "second",
				sceneId: "s2",
				sceneNumber: 2,
				prompt: "second shot",
			}),
		]);

		const second = clipButtons().find((button) =>
			button.textContent?.includes("second shot"),
		);
		act(() => second?.click());

		// The second clip starts 4 s in, which is frame 96 at the layout's 24 fps,
		// and it goes through `jumpTo` so a playing player keeps playing.
		expect(mocks.jumpTo).toHaveBeenCalledWith(96);
		expect(mocks.seekTo).not.toHaveBeenCalled();
	});

	it("scrolls to a sound clip's element too", () => {
		renderTimeline([
			element({ id: "first", sceneId: "s1", sceneNumber: 1 }),
			element({
				id: "line",
				type: "speech",
				role: "overlay",
				layer: "audio",
				sceneId: "s1",
				sceneNumber: 1,
				prompt: "Mia line",
				url: "https://aud/a.mp3",
			}),
		]);

		const line = clipButtons().find((button) =>
			button.textContent?.includes("Mia line"),
		);
		expect(line).not.toBeUndefined();
		act(() => line?.click());

		expect(mocks.scrollToElement).toHaveBeenCalledWith("line");
		expect(mocks.scrollToScene).not.toHaveBeenCalled();
	});
});
