// @vitest-environment happy-dom

import type { PlayerRef } from "@remotion/player";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
	click,
	mountOnCanvas,
	noHistory,
} from "@/app/components/canvas/__tests__/_mount";
import { scrollToElement } from "@/app/components/canvas/utils/scroll-to";
import { TooltipProvider } from "@/components/ui/tooltip";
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
		captions: [
			{
				text: "spoken words",
				startMs: 1000,
				endMs: 2000,
				timestampMs: null,
				confidence: null,
			},
		],
	}),
]);

let player: PlayerRef;
vi.mock("../../player-control-context", () => ({
	usePlayerControl: () => ({ player }),
}));
vi.mock("../../render-layout-context", () => ({
	useLayout: () => ({ layout }),
}));
vi.mock("@/app/components/canvas/utils/scroll-to", () => ({
	scrollToElement: vi.fn(),
}));

let canvas: ReturnType<typeof mountOnCanvas>;
beforeEach(() => {
	player = {
		isPlaying: vi.fn(() => false),
		pause: vi.fn(),
		play: vi.fn(),
		seekTo: vi.fn(),
		getContainerNode: () => null,
		getCurrentFrame: () => 0,
		addEventListener: () => {},
		removeEventListener: () => {},
	} as unknown as PlayerRef;
	canvas = mountOnCanvas();
	canvas.render(
		<TooltipProvider>
			<GenerationQueueProvider initialState={{}} storage={noHistory}>
				<TimelineZoomProvider>
					<Timeline />
				</TimelineZoomProvider>
			</GenerationQueueProvider>
		</TooltipProvider>,
	);
});
afterEach(() => canvas.unmount());

it.each([
	["Scene 2", "closing", 96],
	["Speech", "line", 96],
	["Caption", "line", 120],
])(
	"a click on the %s clip scrolls to its element and seeks to its start",
	async (label, elementId, frame) => {
		await click(`[aria-label^="${label},"]`);

		expect(scrollToElement).toHaveBeenCalledExactlyOnceWith(elementId);
		expect(player.seekTo).toHaveBeenCalledExactlyOnceWith(frame);
	},
);

it("keeps a playing player playing", async () => {
	vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });
	vi.mocked(player.isPlaying).mockReturnValue(true);

	await click('[aria-label^="Scene 2,"]');
	vi.advanceTimersToNextFrame();

	expect(player.play).toHaveBeenCalledOnce();
});
