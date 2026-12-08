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

function renderTimeline(elements: ResolvedElement[]) {
	mocks.layout = layoutOf(elements);
	act(() => root.render(<Timeline />));
}

function clickClip(label: string) {
	const clip = Array.from(container.querySelectorAll("button")).find((button) =>
		button.textContent?.includes(label),
	);
	expect(clip).not.toBeUndefined();
	act(() => clip?.click());
}

const twoScenes = [
	element({ id: "first", sceneId: "s1", sceneNumber: 1 }),
	element({
		id: "second",
		sceneId: "s2",
		sceneNumber: 2,
		prompt: "second shot",
	}),
];

describe("Timeline clip clicks", () => {
	it("scrolls the canvas to the clip's own element, not its scene", () => {
		renderTimeline(twoScenes);
		clickClip("second shot");

		expect(mocks.scrollToElement).toHaveBeenCalledWith("second");
		expect(mocks.scrollToScene).not.toHaveBeenCalled();
	});

	it("jumps to the clip's start frame without the scrub seek", () => {
		renderTimeline(twoScenes);
		clickClip("second shot");

		expect(mocks.jumpTo).toHaveBeenCalledWith(96);
		expect(mocks.seekTo).not.toHaveBeenCalled();
	});

	it("scrolls to a speech clip's element too", () => {
		renderTimeline([
			element({ id: "first" }),
			element({
				id: "line",
				type: "speech",
				role: "overlay",
				layer: "audio",
				prompt: "Mia line",
				url: "https://aud/a.mp3",
			}),
		]);
		clickClip("Mia line");

		expect(mocks.scrollToElement).toHaveBeenCalledWith("line");
		expect(mocks.scrollToScene).not.toHaveBeenCalled();
	});
});
