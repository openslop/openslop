// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import { toFrames } from "@/lib/render/frames";
import {
	PlayerControlProvider,
	usePlayerControl,
} from "@/app/components/player/player-control-context";
import { TimelinePlayhead } from "../timeline-playhead";

const PX_PER_SEC = 100;

const layoutLasting = (trimDurationSec: number) =>
	layoutOf([resolvedElement({ id: "a", type: "video", trimDurationSec })]);
let layout = layoutLasting(60);
const viewport = {
	current: {
		scrollLeft: 0,
		scrollTo({ left }: { left: number }) {
			this.scrollLeft = left;
		},
	},
};
vi.mock("@/app/components/player/render-layout-context", () => ({
	useLayout: () => ({ layout }),
}));
vi.mock("@/app/components/player/player-placement-context", () => ({
	usePlayerPlacement: () => ({ showPlayer: () => {} }),
}));
vi.mock("../timeline-zoom-context", () => ({
	useTimelineZoomContext: () => ({
		viewport,
		viewportWidth: 800,
		pxPerSec: PX_PER_SEC,
	}),
}));

let control: ReturnType<typeof usePlayerControl>;
function Reader({ onRead }: { onRead: (value: typeof control) => void }) {
	onRead(usePlayerControl());
	return null;
}

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
const render = () =>
	act(() =>
		root.render(
			<PlayerControlProvider>
				<Reader onRead={(value) => (control = value)} />
				<TimelinePlayhead />
			</PlayerControlProvider>,
		),
	);

beforeEach(() => {
	layout = layoutLasting(60);
	viewport.current.scrollLeft = 0;
	root = createRoot(container);
	render();
});
afterEach(() => act(() => root.unmount()));

const playheadSec = () => {
	const x = /translateX\(([\d.]+)px\)/.exec(container.innerHTML)?.[1];
	return Number(x) / PX_PER_SEC;
};

it("centers the timeline on a playhead that left the view, and holds still while it stays in it", () => {
	act(() => control.seekTo(toFrames(45, layout.fps)));
	expect(playheadSec()).toBe(45);
	expect(viewport.current.scrollLeft).toBe(4100);

	act(() => control.seekTo(toFrames(46, layout.fps)));
	expect(viewport.current.scrollLeft).toBe(4100);
});

it("stays inside a video that got shorter with no player mounted", () => {
	act(() => control.seekTo(toFrames(45, layout.fps)));

	layout = layoutLasting(10);
	render();

	expect(playheadSec()).toBeLessThan(10);
});
