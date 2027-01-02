// @vitest-environment happy-dom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { noHistory } from "@/app/components/canvas/__tests__/_mount";
import { GenerationQueueProvider } from "@/lib/generation/generation-queue-provider";
import { resolvedElement } from "@/lib/render/__tests__/_resolved-element";
import { TimelineClip } from "../timeline-clip";

const loadPeaks = vi.hoisted(() => vi.fn());
vi.mock("@/lib/components/peaks", async (original) => ({
	...(await original<typeof import("@/lib/components/peaks")>()),
	loadPeaks,
}));

const PX_PER_SEC = 10;
const sound = resolvedElement({
	id: "wind",
	type: "sound",
	trimStartSec: 2,
	trimDurationSec: 5,
	mediaDurationSec: 30,
});

const container = document.body.appendChild(document.createElement("div"));
let root: Root;
beforeEach(() => {
	root = createRoot(container);
});
afterEach(() => act(() => root.unmount()));

const render = () =>
	act(async () => {
		root.render(
			<GenerationQueueProvider initialState={{}} storage={noHistory}>
				<TimelineClip
					clip={{
						key: "clip",
						element: sound,
						start: 0,
						duration: 5,
						minDuration: 0,
					}}
					width={50}
					label="wind"
					selected={false}
					pxPerSec={PX_PER_SEC}
					trim={sound}
				/>
			</GenerationQueueProvider>,
		);
		await vi.dynamicImportSettled();
	});

const skeleton = () => container.querySelector('[data-slot="skeleton"]');
const waveform = () =>
	container.querySelector<HTMLElement>('[style*="mask-image"]');

it("draws the whole sound to scale, shifted to where the clip starts in it", async () => {
	loadPeaks.mockReturnValue(Promise.resolve([0.5, 1]));
	await render();
	await vi.waitFor(() => expect(waveform()).not.toBeNull());

	expect(waveform()?.style.width).toBe("300px");
	expect(waveform()?.style.translate).toBe("-20px");
	expect(skeleton()).toBeNull();
});

it("stops loading and draws no waveform when the sound fails to decode", async () => {
	vi.spyOn(console, "error").mockImplementation(() => {});
	const failed = Promise.reject(new Error("no audio"));
	failed.catch(() => {});
	loadPeaks.mockReturnValue(failed);
	await render();

	await vi.waitFor(() => expect(skeleton()).toBeNull());
	expect(waveform()).toBeNull();
	expect(container.querySelector('[role="img"]')).not.toBeNull();
});
