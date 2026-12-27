// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { scrollToElement } from "@/app/components/canvas/utils/scroll-to";
import { toCaption } from "@/lib/captions/word-captions";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { layoutOf } from "@/lib/render/__tests__/_layout";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import { Timeline } from "../timeline";
import { TimelineZoomProvider } from "../timeline-zoom-context";

const layout = layoutOf([
	resolvedElement({
		id: "opening",
		type: "video",
		trimDurationSec: 4,
		mediaDurationSec: 4,
	}),
	resolvedElement({
		id: "closing",
		type: "video",
		sceneId: "s2",
		sceneNumber: 2,
		trimDurationSec: 4,
		mediaDurationSec: 4,
	}),
	resolvedElement({
		id: "line",
		type: "speech",
		sceneId: "s2",
		sceneNumber: 2,
		trimDurationSec: 4,
		mediaDurationSec: 4,
		captions: [toCaption("spoken words", 1, 2)],
	}),
]);

const { jumpTo } = vi.hoisted(() => ({ jumpTo: vi.fn() }));
vi.mock("../../player-control-context", () => ({
	usePlayerControl: () => ({
		player: null,
		playhead: createStore(() => 0),
		jumpTo,
	}),
}));
vi.mock("../../render-layout-context", () => ({
	useLayout: () => ({ layout }),
}));
vi.mock("@/lib/components/use-element-width", () => ({
	useElementWidth: () => ({
		ref: () => {},
		node: { current: null },
		width: 832,
	}),
}));
vi.mock("@/app/components/canvas/utils/scroll-to", () => ({
	scrollToElement: vi.fn(),
}));

let canvas: ReturnType<typeof mountOnCanvas>;
beforeEach(() => {
	canvas = mountOnCanvas();
	canvas.render(
		<GenerationQueueProvider initialState={{}} storage={noHistory}>
			<TimelineZoomProvider>
				<Timeline />
			</TimelineZoomProvider>
		</GenerationQueueProvider>,
	);
});
afterEach(() => canvas.unmount());

it.each([
	["Scene 2", "closing", 96],
	["Speech", "line", 96],
	["Caption", "line", 120],
])(
	"a click on the %s clip scrolls to its element and jumps to its start",
	async (label, elementId, frame) => {
		await click(`[aria-label^="${label},"]`);

		expect(scrollToElement).toHaveBeenCalledExactlyOnceWith(elementId);
		expect(jumpTo).toHaveBeenCalledExactlyOnceWith(frame);
	},
);

it("draws a guide through the snap target while the dragged edge sits on it", () => {
	const clip = document
		.querySelector('[aria-label^="Scene 2,"]')
		?.closest("li");
	const handle = clip?.querySelector(".cursor-trim-end");
	if (!clip || !handle) throw new Error("no end handle on the closing clip");
	const pointer = (type: string, clientX: number) =>
		act(() => {
			handle.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					button: 0,
					pointerId: 1,
					clientX,
				}),
			);
		});
	const endX = parseFloat(clip.style.left) + parseFloat(clip.style.width);
	const guide = () =>
		document.querySelector(`[style*="translateX(${endX}px)"]`);

	pointer("pointerdown", 100);
	expect(guide()).toBeNull();
	pointer("pointermove", 97);
	expect(guide()).not.toBeNull();
	pointer("pointermove", 60);
	expect(guide()).toBeNull();
	pointer("pointermove", 97);
	pointer("pointerup", 97);
	expect(guide()).toBeNull();
});
