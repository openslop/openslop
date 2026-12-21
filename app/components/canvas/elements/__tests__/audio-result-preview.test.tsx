// @vitest-environment happy-dom

import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { mountOnCanvas } from "@/app/components/canvas/__tests__/_mount";
import { volumeToGain } from "@/lib/canvas/element-attributes";
import type { GenerationJob } from "@/lib/generation/element-generation";
import { AudioResultPreview } from "../audio-result-preview";

vi.mock("@/lib/components/waveform-bars", () => ({
	WaveformBars: () => null,
}));
let element: { type: string; layoutAttributes: { volume: string } };
let job: GenerationJob | null = null;
vi.mock("@/app/components/canvas/elements/generate-controls-context", () => ({
	useGenerateControls: () => ({
		element,
		job,
		queuedReason: null,
		error: null,
		result: { audioUrl: "https://audio/sfx.mp3", durationSec: 2 },
	}),
}));

let canvas: ReturnType<typeof mountOnCanvas>;

function renderPreview() {
	canvas.render(
		<TooltipProvider>
			<AudioResultPreview />
		</TooltipProvider>,
	);
}

beforeEach(() => {
	element = { type: "sound", layoutAttributes: { volume: "2" } };
	job = null;
	canvas = mountOnCanvas();
	renderPreview();
});

afterEach(() => canvas.unmount());

const audio = () => {
	const found = document.body.querySelector("audio");
	if (!found) throw new Error("no audio rendered");
	return found;
};

describe("AudioResultPreview", () => {
	it("plays the result at the element's volume, the gain the player applies", () => {
		expect(audio().volume).toBe(volumeToGain(2));
	});

	it("applies a volume change to the audio already playing", async () => {
		const playing = audio();

		element = { type: "sound", layoutAttributes: { volume: "9" } };
		renderPreview();

		expect(audio()).toBe(playing);
		expect(playing.volume).toBe(volumeToGain(9));
	});

	it("shows the playback time over the clip's length", () => {
		const playing = audio();
		Object.defineProperty(playing, "duration", { value: 12 });
		playing.currentTime = 3;
		act(() => playing.dispatchEvent(new Event("timeupdate")));

		expect(document.body.textContent).toContain("0:03/0:12");
	});

	it("resets the playback time when the clip finishes", () => {
		const playing = audio();
		Object.defineProperty(playing, "duration", { value: 12 });
		playing.currentTime = 12;
		act(() => playing.dispatchEvent(new Event("timeupdate")));
		act(() => playing.dispatchEvent(new Event("ended")));

		expect(document.body.textContent).toContain("0:00/0:12");
		expect(playing.currentTime).toBe(0);
	});

	it("swaps the result for the generating animation while it regenerates", () => {
		job = { state: "generating", startedAt: 0 };
		renderPreview();

		expect(document.body.querySelector("audio")).toBeNull();
		expect(document.body.querySelector("canvas")).not.toBeNull();
	});
});
