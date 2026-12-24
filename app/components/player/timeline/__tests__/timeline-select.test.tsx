// @vitest-environment happy-dom

import { afterEach, beforeEach, expect, it, vi } from "vitest";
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
	usePlayerControl: () => ({ player: null, jumpTo }),
}));
vi.mock("../../render-layout-context", () => ({
	useLayout: () => ({ layout }),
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
